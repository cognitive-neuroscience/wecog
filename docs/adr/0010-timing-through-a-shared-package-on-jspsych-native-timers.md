---
status: accepted
---

# Timing goes through one shared package, on jsPsych's native timers, logging intended and measured values

Every Task presents stimuli and captures responses through one shared timing package that wraps jsPsych's native timers (`setTimeout` for durations, jsPsych's response capture for response times). For every Trial it logs the intended durations next to the measured times. The platform makes no accuracy claims and does no hardware validation, because the lab has no timing hardware. Published benchmarks show jsPsych's response timing is not an outlier but its stimulus-duration error is larger than libraries that schedule on animation frames. Putting all timing behind one package means a switch to animation-frame scheduling later changes that package and no Task.

## Considered Options

- **Animation-frame scheduling in v1**: deferred, not rejected. It would improve stimulus duration but adds custom plugin work, and no jsPsych 7 or 8 benchmark exists to justify it yet.
- **Timing code inside each Task**: rejected, because provenance depends on one verified implementation. This is an exception to the rule that shared packages wait for a second Task.

## Consequences

- The shared timing package now lives inside the task kit ([ADR 0013](0013-tasks-save-through-a-shared-task-kit-and-a-plain-session-client.md)).
- Logged onset and response times are `performance.now()` readings at the moments jsPsych exposes. They are not frame-accurate onsets, and the docs call them logged times.
- The platform logs timing quality (refresh rate estimate, tab switches, dropped-frame hints) and never filters or fixes Trials. Analysts choose their own exclusions.
- A timeout stores a null response time with a `timed_out` flag, not legacy's flat 2000.
