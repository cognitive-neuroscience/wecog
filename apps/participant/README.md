# @wecog/participant

The Participant web app. It is the Host: it takes a Participant through entry, consent, each Step's Task and completion, and owns all server communication for the Task it mounts.

Right now it renders one hello page.

Domain folders will go in `src/` (`entry`, `consent`, `task-host`, `completion`).

## Applies

ADRs 0003, 0005, 0013, 0014, 0019, 0022. Specs: task-contract, reliability, ux-principles.

## Do not

- Build Task code into the app. Load a Task's Bundle at runtime from the Manifest.
- Import the Researcher app. Shared screen parts go in `@wecog/ui`.
- Add Researcher screens or code. This app stays small and fast mid-Task (ADR 0019).
