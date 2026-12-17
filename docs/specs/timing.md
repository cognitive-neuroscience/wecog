# Timing spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0010](../adr/0010-timing-through-a-shared-package-on-jspsych-native-timers.md), [ADR 0011](../adr/0011-every-steprun-has-an-append-only-event-log.md). Evidence: [research/jspsych.md](../research/jspsych.md), [research/stroop-legacy.md](../research/stroop-legacy.md), [research/timing-libraries.md](../research/timing-libraries.md).

## Mechanism

- One shared timing package is used by every Task. It is the only code that schedules stimuli or reads response times.
- It uses jsPsych's native timers and response capture, so it does not use animation-frame scheduling in v1.
- A later switch to animation-frame scheduling changes only this package.

## What is logged per Trial

- The intended durations (for example fixation, maximum response time, feedback).
- A logged onset, as a `performance.now()` reading relative to the StepRun start, at the earliest moment jsPsych exposes.
- The logged offset.
- The response key and a logged response timestamp.
- The response time, computed from the logged onset.
- A `timed_out` flag. A timeout has a null response time, not a flat value.

The core columns are the logged onset, response time, response key and `timed_out`. The intended durations and any Task-specific values go in the Trial's JSON column. A wall-clock anchor is recorded once per StepRun so absolute times can be derived.

## Logged, not guaranteed

Logged onsets are readings at the moments jsPsych allows, not frame-accurate onsets. The docs and exports call them logged times. The platform makes no accuracy claim and does no hardware validation, because the lab has no timing hardware.

## Environment timing data

- The screen refresh rate is estimated passively from frame intervals during each Block.
- Tab focus and visibility changes and fullscreen state are logged as StepRun events.

## Exclusions

The platform logs timing quality but never filters, fixes or drops Trials. Analysts choose their own exclusions.

## StepRun event log

Each StepRun has an append-only event log. Each event has a sequence number, a time relative to the StepRun start, a type and a JSON payload.

- **Logged:** key presses (key code and time), mouse and touch clicks and presses, scrolling, tab focus, blur and visibility changes, fullscreen, resize and orientation changes, connection loss and recovery, upload retries, errors, and Task milestones (an instruction viewed, a Block started or finished).
- **Not logged:** mouse movement, the characters typed into free-text fields (a key press there is an event without its character), clipboard contents, and anything outside the page.
- The consent Content must disclose interaction logging. The wording belongs to the lab's ethics protocol.

## Mounting

Tasks are mounted in a plain DOM container in v1. The plain-data contract keeps an iframe possible later.

## Stroop (v1) parameters

These are Manifest config values, so changing them means a new Manifest.

- Practice: 15 Trials, 8 congruent, with feedback.
- Main block: 60 Trials, 40 congruent, with feedback only on a timeout. The 2:1 congruent ratio is kept as in legacy.
- Fixation 1000 ms, maximum response time 2000 ms, feedback 500 ms, inter-trial delay 0.
- Keys 1, 2 and 3 are red, blue and green. A correct answer scores 10.
- Ink colours are drawn from the seed.
- The four counterbalance groups are dropped, because legacy drew them and never used them. Stroop has no counterbalance condition.
- Legacy bugs are not carried over: the timer starting before paint, a stray key press overwriting the previous Trial's timestamp, and a timeout stored as 2000.

## Known limitations

- No hardware validation and no accuracy claims.
- Published benchmarks show jsPsych's response timing is not an outlier, but its stimulus-duration error is larger than libraries that schedule on animation frames (Anwyl-Irvine 2021: +26 ms for jsPsych 6.0.5, against about +10 ms for lab.js and −6 ms for PsychoJS). No benchmark of jsPsych 7 or 8 was found.
- Response-time lag depends heavily on browser and operating system.

## Open for other tickets

- Retry and buffering behaviour for event and Trial batches: reliability ticket.
- Who may read StepRun events: the same people as the StepRun's Trial data ([access.md](access.md)).
- Legacy Stroop Trials have no events. A timeout becomes an empty response time with `timed_out`, and intended durations come from config ([stroop-migration.md](stroop-migration.md)).
