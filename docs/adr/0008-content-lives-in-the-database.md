---
status: accepted
---

# Content lives in the database and is published as immutable versions

Instructions, questionnaire items and translations change and will be editable, so Content lives in the database and not in git or as files. A Content has one editable draft and moves to an immutable published Content Version, and a published version is only changed by starting a new draft. One Content Version holds the text for all languages, so a translation edit creates a new Content Version. v1 has no editor, so Stroop's first English and French Content is loaded once by a bootstrap import command that reads a file and writes Content Version 1 as published. The file is only input. The database is the only source of truth afterwards.

## Consequences

- A Step cannot allow a language that its Content Version has no text for (ADR 0022).
- A Content can have an owner Organization. A Content with no owner is platform-provided.
- v3 adds the editing UI on the same tables.
