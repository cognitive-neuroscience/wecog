---
status: accepted
---

# Raw Trial data is immutable; later handling is annotation and audit

Provenance describes how data was produced, and it must not change. Raw Trial data is append-only and its Provenance Record never changes. Anything done afterwards, such as an analyst's exclusion, is a separate annotation beside the raw data, and exports, corrections and deletions are audit-log entries (ADR 0017).

## Considered Options

- **Versioning the data on every correction**: rejected, because provenance would then also have to track every later action, and every fix would raise the question of whether it is a new version of the data.
