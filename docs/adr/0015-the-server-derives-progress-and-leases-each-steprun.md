---
status: accepted
---

# The server derives progress and leases each StepRun

Legacy kept the participant's position as a separate counter that drifted from the real data. Now the server works out the next Step as the first Step in the Snapshot with no completed StepRun, and the client never sends an index. A batch must name a StepRun that the server issued to this Participant and that is currently open, or it is rejected. When a device resumes a StepRun, the server issues a lease number, bumped if another device held it. Batches carry the lease, and batches with an old lease are rejected, with the raw payload kept in the archive. Without this, two devices could both claim the same Block attempt under one StepRun. The client environment (browser, screen, timezone) is recorded per lease, so a resume on another device is visible.

## Considered Options

- **A stored position that the client updates**: rejected, because it can drift from the data, which is what happened in legacy.

## Consequences

- The lease stops two devices from writing into the same StepRun. It does not stop someone else using a known external id, and neither does the Participant token (ADR 0016).
- `sessions` has no stored position column.
