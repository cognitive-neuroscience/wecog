# Reliability spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0013](../adr/0013-tasks-save-through-a-shared-task-kit-and-a-plain-session-client.md), [ADR 0014](../adr/0014-the-server-confirms-data-before-progress-is-released.md), [ADR 0006](../adr/0006-insert-only-trial-storage-enforced-by-the-database.md).

## Who does what

- **Task**: calls `recordTrial(data)` (no waiting) and `await finishBlock()`. That's all.
- **Task kit**: the shared package that wraps jsPsych. It records Trials automatically and calls `finishBlock()` at Block boundaries.
- **Session client**: plain TypeScript in the host, no React. It buffers, sends, retries and confirms data.
- **React**: only shows what the session client says.

## The saving flow

1. The Task records a Trial. It goes into a local buffer (IndexedDB, with memory as a fallback and a warning if IndexedDB is blocked).
2. The session client sends small batches every few seconds, whatever Block the Task is in. Saving does not wait for a Block to end. The Task never triggers a batch.
3. The server saves each batch in one transaction and replies with the highest contiguous index it holds.
4. The client deletes buffered data the server has confirmed, and resends any gap.
5. `finishBlock()` forces a flush and returns only when everything up to that Block's save point is confirmed. The next Block can't start before that.

## Blocks

- Blocks are checkpoints for resume, not what triggers saving.
- The Task author marks the Block boundaries. A Task with no natural breaks is one Block.
- The Task author wraps each Block in the task kit's `block()` helper, which calls `recordTrial` and `finishBlock` automatically ([task-contract.md](task-contract.md)).
- When a Block restarts as a new attempt, the Trials from the unfinished attempt stay saved and are marked superseded.

Resending is safe, because identical duplicates are ignored and conflicting ones are rejected (ADR 0006).

## When the connection drops

- The Task keeps running until the end of the current Block, then waits at the Block boundary. The next Block doesn't start until the last one is confirmed.
- The client retries with growing waits (and some random spread) for as long as the page is open.
- If the Participant returns in the same browser, the buffered data sends then. On another device, the unconfirmed Block restarts as a new attempt, following the resume rule.

## Keeping data safe

1. **Whole batches only.** One database transaction per batch.
2. **Shape check.** Each Trial and event is checked against the shared types. A bad one is rejected, the raw payload is kept in the archive and the StepRun is flagged.
3. **No overwrites.** Identical resends are ignored, and conflicting ones are rejected and logged (ADR 0006).
4. **Final tally.** At the end of a StepRun, the client sends the Trial count. The server checks it against what it holds and against the highest contiguous index. A mismatch flags the StepRun `integrity_failed`. Data is kept and never silently fixed.

There are no checksums, by the lab's decision.

## StepRun status

- Stored: started, completed, `integrity_failed`. Status changes are also written to the StepRun's event log, so the history is kept.
- **Abandoned** is worked out when someone looks: not finished, and no activity for 30 minutes. It's only a label. Nothing is deleted or locked, and it doesn't affect the completion code.
- There is no heartbeat, because the batches and the event log already show recent activity.
- A Participant who returns resumes the same StepRun at the last confirmed Block. There is no automatic expiry. The Researcher closes the Study when it should stop: closed to new lets people in progress finish, and closed stops them at their next Step ([ux-principles.md](ux-principles.md)).
- The researcher's dashboard shows in progress, abandoned and completed. Exports include abandoned StepRuns with their status, and analysts decide what to do with them.

## What the Participant sees

- **Normal**: saving is silent.
- **Reconnecting**: a friendly pause screen that says their progress is safe.
- **Can't continue**: a short message with a reference code they can send to the researcher.

"Error" is never shown when the data saved. A Task crash shows "can't continue" and offers to retry the Block.

## Finishing

The server issues the completion code only after it has confirmed and checked the data of every StepRun in the Session.

## Error reporting

- Client errors are written to the StepRun's event log.
- They are also sent to Sentry, tagged with the StepRun id, the Manifest hash and the stepLanguage, so logs can be filtered per run.

## Participant token

Writes carry a Participant token (a signed JWT in an HttpOnly cookie) scoped to one Session and its StepRuns. It refreshes with each confirmed batch. If it expires mid-Task, the buffered data is kept, the reconnecting screen asks for the external id again, and entering it resumes with a new lease. See [access.md](access.md).

## Ownership, position and leases ([ADR 0015](../adr/0015-the-server-derives-progress-and-leases-each-steprun.md))

- **Ownership check:** a batch must name a StepRun that the server issued to this Participant and that is currently open. Otherwise it is rejected.
- **Derived position:** the server works out the next Step as the first Step in the Snapshot with no completed StepRun. The client never sends an index.
- **Multi-device lease:** when a device resumes, the server issues a lease number, bumped if another device held the StepRun. Batches carry it, and batches with an old lease are rejected, with the raw payload going to the archive. The lease does not stop someone else using a known external id, and neither does the Participant token ([access.md](access.md)).
- **Client environment per lease:** it is recorded each time a device resumes, not once per StepRun.

## Open for other tickets

- Batch size and interval, and the retry waits: set when building and tuned from real use.
- Sentry is the hosted service, never receives external ids, and keeps error history 90 days ([architecture.md](../architecture.md)). Exact setup is chosen when building.
