# Stroop migration spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decision: [ADR 0018](../adr/0018-legacy-stroop-data-joins-the-main-tables-under-a-placeholder-manifest.md). Legacy facts: [stroop-legacy.md](../research/stroop-legacy.md), [legacy-model.md](../research/legacy-model.md).

This spec decides how legacy Stroop data fits the new model. Running the migration is a separate job.

## What legacy data looks like

- One `participant_data` row per (Study, task slot, user). Practice (15 Trials) and main (60 Trials) are one list, told apart only by `isPractice`. A re-run is appended to the same row.
- No code version, Snapshot, seed or counterbalance group is stored.
- A timeout is stored as a response time of exactly 2000 ms.
- The word shown is not stored, so it is lost for incongruent Trials.
- `submitted` is overwritten by stray keypresses and is not a reliable time.
- Crowdsourced Participants have a free-text id (Prolific-style). Account holders have a numeric user id.

## What moves over

- Every `participant_data` row whose task slot is the Stroop Task (task 4).
- The minimum around it: the Organization, each Study's name and owner, and the Participants.
- Not moved: data from other Tasks (each waits for its own v2 parity), Researcher passwords (Researchers are invited fresh), and the legacy rows themselves (the lab keeps its own backup).

## Where it goes

Legacy data goes into the same tables as new data, converted to the new format. After migration, the new tables are the only reference point. Each migrated record is labelled, so exports and screens can tell old from new.

## What legacy data points to

- A Task line named **Stroop (legacy)**, separate from the new Stroop, so filtering by Task never mixes old and new runs.
- Its Manifests pin a **placeholder Bundle**: a Bundle record with no code, marked as a placeholder. It stands for "the code that ran is unknown".
- Each Manifest's config is the Stroop config from that Study's latest legacy Snapshot. Studies with the same config share a Manifest.
- Its Content Version holds the legacy English and French instruction text from the canonical SQL.
- Manifests on a placeholder Bundle can never be pinned by a new Study Snapshot.
- Each migrated Study gets one Snapshot created by the migration, holding just the Stroop (legacy) Step.
- Every migrated StepRun's Provenance Record is marked **assigned by migration, not recorded at the time**. Seed, counterbalance condition, client environment and the attested Bundle hash are empty.

## Participants

- Every Participant gets a new random id in the platform.
- A crowdsourced Participant's legacy id becomes their external id in that Study.
- An account holder becomes a per-Study Participant with a new random external id. Emails are never used as ids, and the legacy `userID` Trial field is dropped.
- The list matching old account ids to new ids is written only to the migration report, which is kept with the backup and never loaded into the platform.

## Sessions, StepRuns and Blocks

- One legacy row becomes one Session with one StepRun.
- If the row matches the expected pattern, the practice Trials become Block 1 and the main Trials Block 2, each with one attempt. The expected Trial counts come from that Study's config, not fixed numbers.
- A row that does not match (re-runs, extra or missing Trials, out-of-order practice) is not split by guesswork. It goes into one Block and the StepRun is flagged **irregular**.
- A run the Participant skipped keeps a **skipped** flag.
- No StepRun Events, leases or Block checkpoints are created, because legacy recorded none.

## Trial fields

| Legacy                                                                          | New                                                                                                                         |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `trial`                                                                         | Trial index                                                                                                                 |
| `actualAnswer`, `userAnswer`, `isCongruent`, `isCorrect`, `score`, `isPractice` | Kept as Task-specific fields                                                                                                |
| `responseTime`                                                                  | Response time. On a timeout it becomes empty with `timed_out`.                                                              |
| `submitted`                                                                     | Kept as `legacy_submitted`. Never used as an onset or response time.                                                        |
| `userID`, `studyId`                                                             | Dropped. They are carried by the Session and Study.                                                                         |
| (word shown on incongruent Trials)                                              | Left empty, never guessed.                                                                                                  |
| (fixation, feedback, maximum response time)                                     | Filled in as **intended** times from the Study's config. **Measured** times stay empty, because legacy never measured them. |
| (logged onset)                                                                  | Empty.                                                                                                                      |

## Dates, status and completion codes

- Legacy stored one time per row: when the first Block arrived. It becomes the StepRun's start time, marked approximate.
- A StepRun is complete when its main Block has the number of Trials set in the config. Otherwise it is incomplete or irregular.
- A legacy Session is complete when its Stroop StepRun is complete.
- Crowdsourced completion codes carry over.

## Exports

- Every export has a column saying whether a StepRun's provenance was recorded or assigned by migration.
- Any export or screen grouped by Manifest or Task lists legacy runs separately by default.

## The migration script

- Safe to re-run: running it twice gives the same result.
- Never changes the legacy database.
- Produces a report: legacy rows in versus StepRuns out, Trials in versus Trials out, every flagged row and why, and every row it could not map. Nothing is dropped silently.
- One dry run against the real legacy database before v1, because the production Stroop config and any per-Study overrides are still unconfirmed.
- The lab's backup of the legacy database must be kept for as long as the migrated data, so mistakes can be fixed later.

## Open

- Confirm the production Stroop config and per-Study overrides: needs the dry run.
- The migration writes through the migrator database role (ADR 0020).
