---
status: accepted
---

# Legacy Stroop data joins the main tables under a placeholder Manifest

Legacy Stroop data is converted into the same Session, StepRun and Trial tables as new data, so the new tables are the only reference point and one export covers both. Legacy never recorded which code produced a row, so legacy StepRuns point to Manifests in a separate **Stroop (legacy)** Task line. Those Manifests pin a placeholder Bundle that holds no code, plus each Study's legacy config and the legacy instruction text. Every legacy Provenance Record is marked "assigned by migration, not recorded at the time". Rows that don't fit the expected shape are flagged irregular instead of being split by guesswork.

## Considered Options

- **Separate legacy tables**: rejected, because every export, screen and dashboard would have to read two places.
- **No Manifest for legacy StepRuns**: rejected, because every StepRun should point to a Manifest.
- **Point legacy data at the new jsPsych Stroop Manifest, with a label**: rejected, because that Manifest's code definitely did not produce the data (it times things differently and fixes legacy bugs), and filtering by it would mix old and new runs.
- **An archived build of the old axon code as the Bundle**: rejected, because nobody knows which axon commit was live for each row.

## Consequences

- ADR 0012 gets one exception: a placeholder Bundle can back a Manifest, but such Manifests can never be pinned by a new Study Snapshot.
- Analysts see legacy runs as a separate Task and by an "assigned by migration" column.
- The lab's own backup of the legacy database replaces a raw archive copy, so it must be kept as long as the migrated data.
