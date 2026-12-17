---
status: accepted
---

# The server confirms data before progress is released

Legacy sent data once, with no checks and no retry, and told Participants "error" even when the data had saved. Now progress depends on the server confirming the data. A Block's save point only counts after the server confirms everything up to it, the next Block can't start before that, and the completion code is only issued after the server has checked every StepRun. Four layers guard the data: whole batches saved in one transaction, a shape check against the shared types, no overwrites (ADR 0006), and a final tally for each StepRun made of the Trial count and the highest contiguous index. A mismatch flags the StepRun `integrity_failed`. We never fix data silently. The lab does not want checksums, so there are none.

## Considered Options

- **Trust the connection and only retry on failure**: rejected, because a retry cannot detect data that arrived incomplete.
- **Checksums on batches and on the local buffer**: dropped at the user's request.

## Consequences

- A dropped connection pauses the Task at a Block boundary and never loses a confirmed Block.
- Participants see only three states: normal, reconnecting and can't continue. "Error" is never shown when the data saved.
