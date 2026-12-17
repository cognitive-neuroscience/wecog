---
status: accepted
---

# Every StepRun has an append-only log of detectable interactions

Legacy kept only one timestamp per Trial and lost stray key presses and tab switches, so the record of what a Participant actually did was thin and sometimes wrong. Each StepRun now has an append-only event log of every interaction we can reasonably detect: key presses (key code and time), mouse and touch clicks, scrolling, tab focus and visibility changes, fullscreen and resize changes, connection loss and recovery, upload retries and errors, plus Task milestones such as an instruction viewed or a Block started and finished. Mouse movement is not logged.

## Considered Options

- **Sampled mouse movement**: rejected by the lab, to keep the log small and the monitoring narrower.

## Consequences

- Free-text content is never logged: a key press inside a text field is recorded as an event without its character. Clipboard contents and anything outside the page are never logged.
- The consent Content must tell Participants that interactions during a Task are recorded. The wording is a decision for the lab's ethics protocol.
- Events are insert-only, like Trials, and a retried batch with identical content is ignored.
