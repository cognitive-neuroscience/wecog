---
status: accepted
---

# A Manifest pins everything a Task needs

A Manifest pins one Bundle, one immutable config, one published Content Version and, if the Task takes one, one stimuliSource Version. The whole Task can be constructed from the Manifest alone. The Manifest is the Task's provenance: one hash covers the Bundle hash, config hash, Content Version hash and stimuliSource Version hash. A Step pins one Manifest, and keeps only per-Step settings: stepLanguage, order and other metadata. A change to any pinned part is a new Manifest.

A **stimuliSource** is a new kind of versioned data, parallel to Content. It is a named line of immutable, hashed stimuliSource Versions stored in the database. It holds the base data a Task draws its stimuli from, for example a list of activities, and any mapping from a counterbalance condition to a pool. It is not instructions, so it does not belong in Content. The Task code picks and orders stimuli deterministically from the stimuliSource using the seed and counterbalance condition. A Task may have no stimuliSource, as consent forms and info displays do not.

This supersedes [ADR 0007](0007-manifest-pairs-a-bundle-with-an-immutable-config.md), which left Content on the Step.

## Considered Options

- **Step pins Content and stimuliSource beside the Manifest**: rejected. "What exactly ran" would be spread across Step pins, the Provenance Record would carry more fields, and config, Content and stimuliSource could not be validated against the Bundle's schemas as one set when a Study is built.
- **stimuliSource inside Content**: rejected, because Content is instructions, questionnaire items and translations. Stimuli are a separate concern with their own schema.
- **stimuliSource inside config**: rejected, because pools can be large and are authored by researchers, and config is a small parameter set.

## Consequences

- Exception: migrated legacy data uses Manifests on a placeholder Bundle that holds no code (ADR 0018).
- Creating a Manifest validates the config, the Content Version and the stimuliSource Version against the schemas the Bundle declares. Only published Content Versions and stimuliSource Versions can be pinned.
- Content and stimuliSource stay separate named lines. Many Manifests can share one of them. The Manifest is what pins a specific version.
- Content and stimuli rarely change after a Task is developed, so the number of Manifests stays small. Any such change, including adding a language to Content, means a new Manifest, and a Study must then move its Step to it.
- The Provenance Record shrinks to the Manifest, Study Snapshot, stepLanguage, seed, counterbalance condition and client details.
- A Task is still a named, linear line of Manifests in the sense of [ADR 0009](0009-no-forks-variants-are-new-named-lines.md): later means later, not better.
- stepLanguage is recorded per StepRun, and a Step only narrows the allowed languages (ADR 0022). The platform checks them against the pinned Content when a Study Snapshot is created.
- Only the Platform Administrator creates Manifests in v1 (ADR 0016). A shortcut for creating one by swapping a single pinned part is later work.
