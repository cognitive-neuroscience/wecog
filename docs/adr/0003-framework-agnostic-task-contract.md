---
status: accepted
---

# Tasks talk to the host only through a framework-agnostic, plain-data contract

A Bundle exports a function that the host (the React app) calls with a container and a context, and the Task runs inside it. The contract exposes neither React nor jsPsych types, so jsPsych is the only engine in v1 but not a platform dependency. The Task and host communicate only through plain, serializable data, so a Bundle can be mounted in a DOM container or an iframe. The Task never touches the network: it emits events (Trial recorded, Block finished, Task finished), and the host's session client owns persistence, buffering, retries and resume.

## Considered Options

- **Tasks as React components**: rejected, because it would tie every Task to the app's UI framework.
- **Tasks saving their own data**: rejected, because the legacy overwrite bug came from upload logic spread across the client; one session client owns it now.

## Consequences

- Resume works at Block level only: the host passes the last completed Block, saved state and the seed, and a Participant who leaves mid-Block restarts that Block.
- jsPsych has no persistence or resume of its own, so the host owns both.
