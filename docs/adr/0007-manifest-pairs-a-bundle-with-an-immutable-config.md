---
status: superseded by ADR 0012
---

# A Manifest pairs one Bundle with one immutable config

Config is not baked into the Bundle. A Manifest is a pairing of one Bundle and one immutable config, stored as JSON in the database and hashed. One Bundle can be paired with many configs, and a config change is a new Manifest while the Bundle is reused. Each Bundle declares a schema for its config, and the platform validates every pairing when a Manifest is created. There are still no per-Study config overrides. A Step pins a Manifest, so the Manifest alone identifies the code and parameters that ran.

This supersedes [ADR 0004](0004-task-config-is-baked-into-the-bundle.md).

## Considered Options

- **Config baked into the Bundle**: rejected, because every variant of a parameter set would need its own Bundle build.
- **Per-Study config overrides**: still rejected, as in legacy `study_tasks.config`. They make the parameters of a StepRun depend on a Study edit instead of a pinned Manifest.

## Consequences

- The Provenance Record stores the Manifest, the Bundle hash and the config hash.
- Without the schema check, a Bundle could be paired with a config it cannot read.
