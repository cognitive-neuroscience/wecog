---
status: accepted
---

# One append-only audit log for Researcher and admin actions

Legacy had no record of who exported, deleted or changed anything. Now there is one append-only audit log for the whole platform. It records exports, deletions, Session moves, Snapshot publishes, Manifest, Content and stimuliSource changes and deprecations, role and Study Member changes, and logins. Each entry names who, what, when, the Organization, the Study and the target by internal id, so it can be filtered by any of them. It never holds an external id, so a deleted Participant cannot be traced back through it. What Participants do stays in each StepRun's own event log (ADR 0011), so the audit log does not fill up with keypresses.

## Considered Options

- **System logs only**: rejected, because they are usually deleted after weeks, can be edited by anyone with server access, are hard to search per Study, and easily leak external ids.
- **One log per Study or per StepRun**: rejected, because Organization-level actions such as role changes have no Study, and one table with tags filters just as well.

## Consequences

- The application database role can only insert into the audit log.
- Entries outlive what they describe, including deleted Participants.
- v1 stores and queries the log but has no screen. A viewer comes with the v4 dashboards.
