---
status: superseded by ADR 0007
---

# Task config is baked into the Bundle; a change means a new Manifest

Most Tasks are not truly configurable and few Studies change the original parameters, so a Task's timing and structure parameters live in its code and are covered by its Manifest. A parameter change is a new Task version with a new Manifest. There is no config schema and no per-Study config override, a deliberate break from legacy's `study_tasks.config`. Only Content (participant-facing text and items) is separate, and it has a schema.

## Consequences

- The Manifest alone identifies the parameters, so the Provenance Record needs no config hash.
- A per-Study variation of a Task needs its own Task version.
