# Provenance spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0001](../adr/0001-server-written-provenance-record-per-steprun.md), [ADR 0002](../adr/0002-raw-trial-data-is-immutable.md).

## Unit

One **Provenance Record** per StepRun. A Session links to its Study Snapshot, and Trials inherit the record through their StepRun.

## Contents

- Study Snapshot id.
- Manifest: Task, version, manifest hash, commit hash, Bundle hash, config hash, Content Version hash and stimuliSource Version hash (if any). The Manifest alone identifies the code, parameters, content and stimuli.
- stepLanguage.
- Version of every pinned shared package.
- Runtime versions: jsPsych and the platform build.
- Randomisation seed, so a Trial sequence can be regenerated. Each Block attempt's seed is worked out from it, the Block number and the attempt number.
- Counterbalance condition, and the strategy that assigned it.
- Client environment: browser, screen, timezone. It is recorded per lease (each resume on a device), not once per StepRun.
- Hash of the Bundle the client actually loaded.

## Writing

1. The server writes the record when a StepRun starts.
2. Code and content identity come from the Study Snapshot, never from the client.
3. The client attests the hash of the Bundle it loaded and its environment. The server flags a mismatch with the Snapshot.
4. The record is immutable once written.

## Builds

A Bundle can only be released from a tagged, clean commit, and only a released Bundle can back a Manifest. Development builds are flagged unreleasable and cannot be pinned by a Study Snapshot.

## Verification

Recompute hashes from the stored Bundle, assets, Content Version and stimuliSource Version and compare them to the Provenance Record. There is no cryptographic signing in v1. A periodic integrity check is a later operations item.

## Migrated legacy data

Legacy Stroop StepRuns point to Manifests on a placeholder Bundle in a separate Stroop (legacy) Task, and their record is marked "assigned by migration, not recorded at the time". Seed, condition, environment and the attested Bundle hash are empty. See [stroop-migration.md](stroop-migration.md) and ADR 0018.

## Boundary

Provenance covers how data was produced only. Raw Trial data is append-only. Analyst exclusions are annotations beside the raw data. Exports, corrections and deletions are audit-log entries ([access.md](access.md), ADR 0017).

## Counterbalance assignment

- The server assigns the condition when a StepRun starts.
- The strategy is part of the Step's settings, frozen in the Study Snapshot. Possible strategies include random, balanced (the least-used condition so far), worked out from the Participant's id, or a fixed condition. Strategies other than the first one a Task needs are added as Tasks need them.
- The conditions themselves come from the Manifest (its config or stimuliSource).
- Stroop has no counterbalance condition ([timing.md](timing.md)).

## Where it is stored

The record's columns are on `step_runs` in [data-model.md](data-model.md).
