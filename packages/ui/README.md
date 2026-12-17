# @wecog/ui

Shared screen parts for the Participant and Researcher apps, and the interface translations.

Right now it exports one `Heading` component. React is a peer dependency, so each app brings its own copy.

## Applies

ADR 0022. Spec: ux-principles.

## Do not

- Import an app, or anything from `task-kit` or `session-client`.
- Put participant-facing Task text here. That is Content, stored in the database (ADR 0008).
