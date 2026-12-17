# @wecog/ui

Shared screen parts for the Participant and Researcher apps, and the interface translations.

Right now it exports one `Heading` component. React is a peer dependency: the app that uses `ui` supplies React. `ui` also lists React as a dev dependency so its own tests and type checks run. Both come from the pnpm catalog, so today they are the same copy. If the versions ever drift apart, `ui` could load a second copy of React, which breaks hooks. To stop that, both apps set `resolve.dedupe` for `react` and `react-dom` in `vite.config.ts`, so Vite always uses the app's copy. Keep that setting in any new app that uses `ui`.

## Applies

ADR 0022. Spec: ux-principles.

## Do not

- Import an app, or anything from `task-kit` or `session-client`.
- Put participant-facing Task text here. That is Content, stored in the database (ADR 0008).
