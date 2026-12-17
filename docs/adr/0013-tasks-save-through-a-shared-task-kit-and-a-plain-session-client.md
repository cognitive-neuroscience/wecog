---
status: accepted
---

# Tasks save through a shared task kit and a plain session client

Saving data is the app's job, not the Task's. A plain TypeScript **session client** (no React) buffers, sends and confirms a StepRun's data in small batches every few seconds, and React only shows its state. A Task makes just two calls: `recordTrial(data)`, which never waits for the server, and `await finishBlock()`, which returns once the server has confirmed the Block's data and the way is clear. A shared **task kit** wraps jsPsych so Trials are recorded automatically and `finishBlock()` is called at Block boundaries. The task kit also holds the timing code from ADR 0010, the seed and access to the Task's context. A Task author writes almost no saving code.

This is a second exception to the rule that shared packages wait for a second Task, for the same reason as timing: every Task needs it, and one verified copy beats many.

## Considered Options

- **Each Task talks to the saving code itself**: rejected, because every new Task would repeat the same fragile logic, and that repeated logic is where legacy lost data.

## Consequences

- If the connection drops, `finishBlock()` just takes longer. The host shows a "reconnecting" screen outside the Task's container, and the Task doesn't need to know.
- The only thing that comes back to a Task is the resume point, given when it starts.
