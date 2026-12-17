# @wecog/researcher

The Researcher web app, where Researchers build Studies, manage people and export data.

Right now it renders one hello page.

Domain folders will go in `src/` (`studies`, `data`, `people`, `admin`).

## Applies

ADRs 0008, 0009, 0016, 0017, 0019, 0021. Specs: ux-principles, versioning, access.

## Do not

- Import the Participant app. Shared screen parts go in `@wecog/ui`.
- Decide permissions in the browser. The API's policy layer is the only judge (ADR 0016).
