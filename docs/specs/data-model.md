# Data model spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0016](../adr/0016-permissions-are-checked-per-object-in-one-server-policy-layer.md), [ADR 0017](../adr/0017-one-append-only-audit-log-for-researcher-and-admin-actions.md), [ADR 0005](../adr/0005-participants-are-per-study-identities-not-accounts.md), [ADR 0006](../adr/0006-insert-only-trial-storage-enforced-by-the-database.md), [ADR 0001](../adr/0001-server-written-provenance-record-per-steprun.md), [ADR 0002](../adr/0002-raw-trial-data-is-immutable.md). The database is PostgreSQL, accessed with plain SQL (ADR 0020). Columns below are conceptual.

## Tables

**People and organizations**

- `organizations`: id, name.
- `users`: the generic table for anyone who logs in. Columns: id, email, credentials, `is_platform_admin`, `organization_id` and `organization_role` (Admin, Member or Guest). The Organization columns are empty for the Platform Administrator and for a future account-based Participant. One Organization per Researcher in v1.
- `non_account_participants`: id (internal, hidden), `study_id`, `external_id`, entry source, created_at. Unique on (`study_id`, `external_id`). No credentials and no link to `users`.

**Studies**

- `studies`: id, `organization_id`, created_by, name, studyLanguage (preselected at entry), status (open, closed to new, closed), draft Step list (one JSON list, checked by Zod on every save, with a version number so a save over someone else's change is refused with "please reload"), `current_snapshot_id`. Changing `current_snapshot_id` affects only new Sessions.
- `study_members`: `study_id`, `user_id`, added_by, added_at. The creator is added when the Study is created. See [access.md](access.md).
- `study_snapshots`: id, `study_id`, created_at, created_by. Immutable.
- `snapshot_steps`: `snapshot_id`, position, `manifest_id`, allowed languages (optional; empty means every language in the Content Version), counterbalance assignment (strategy and its settings, if the Task has conditions), other metadata. Content and stimuliSource come through the Manifest. Immutable.

**Sessions and data**

- `sessions`: id, `non_account_participant_id` (unique, so one Session per Participant), `snapshot_id`, status, `is_test`, started_at, completed_at, completion code. The next Step is derived (the first Step in the Snapshot with no completed StepRun), not stored.
- `session_snapshot_moves`: `session_id`, from and to snapshot, moved_by, moved_at, reason. Only an Organization Admin can move a Session, and the move is also an audit-log entry. A Session that has moved is marked as spanning Snapshots and exports flag it.
- `step_runs`: server-issued id, `session_id`, Step position, status (started, completed or `integrity_failed`; abandoned is worked out from the last activity, not stored), started_at, finished_at, a wall-clock anchor for its relative timestamps, the final tally sent by the client (Trial count and highest contiguous index), and the Provenance Record: Study Snapshot, `manifest_id` (which gives the Content Version and stimuliSource Version), stepLanguage (the language actually used, ADR 0022), package and runtime versions, seed, counterbalance condition, attested Bundle hash and a mismatch flag. Also the current lease number, a provenance source (recorded, or assigned by migration), and for migrated StepRuns an irregular flag, a skipped flag and the legacy study id and task slot. Immutable once written.
- `step_run_leases`: `step_run_id`, lease number, started_at, client environment (browser, screen, timezone). Insert-only. A new lease is issued each time a device resumes the StepRun. See [reliability.md](reliability.md).
- `block_checkpoints`: `step_run_id`, block index, attempt, finished_at, saved state (the Task's optional Block state, checked against the Bundle's schema, about 64 KB at most). Resume reads the last one.
- `trials`: `step_run_id`, block index, block attempt, trial index, a small common core (logged onset, response time, response key, `timed_out`), and a JSON column for intended durations and Task-specific fields. A null response time with `timed_out` marks a timeout. Insert-only. Unique on (`step_run_id`, block index, block attempt, trial index).
- `step_run_events`: `step_run_id`, sequence number, time relative to StepRun start, type, payload JSON. Insert-only. Unique on (`step_run_id`, sequence number). See [timing.md](timing.md).
- `event_archive`: id, `step_run_id`, received_at, idempotency key, raw payload. Append-only.

**Audit**

- `audit_log`: id, at, `actor_user_id`, action, `organization_id`, `study_id` (if any), target type and internal target id, details JSON. Insert-only. Never holds an external id. Entries outlive what they describe. See [access.md](access.md).

## Rules

- Every id the platform generates is random, never a counting number (1, 2, 3). Database keys are UUIDv7. Where people see or type an id (Researcher URLs, a Participant's reference code, Study entry links), a short random code of about 10 characters is used instead.
- A batch must name an open StepRun that the server issued to this Participant, and carry its current lease number. Otherwise it is rejected and the raw payload goes to the archive.
- Consent is a StepRun of the consent Task. No separate consent table.
- Test Sessions (`is_test`) come from a Researcher previewing a Study, and exports leave them out by default.
- The application database role cannot `UPDATE` or `DELETE` `trials`, `step_run_events`, `event_archive`, `step_runs`, `snapshot_steps` or `audit_log`.
- Deletion is a privileged, audited operation through a separate database role. An Organization Admin can delete data in their own Organization's Studies, and the Platform Administrator anywhere. Deleting a Participant removes their row, Session, StepRuns, leases, checkpoints, Trials, events and archive. The audit entry keeps only the internal id and counts.
- A StepRun's superseded Trials are those from an earlier attempt of a Block that has a later attempt.
- A retried batch with identical content is ignored. A duplicate key with different content is rejected and logged.
- Participants may also be Researchers. Nothing prevents a `users` row from also being used through a `non_account_participants` row, with no link between them.

## Not in v1

- Annotations (analyst exclusions): to be added when in-platform exclusions are wanted.
- Multiple Organizations per Researcher.
- Account-based Participants. They will be rows in `users`, and Sessions will then need to reference either a `non_account_participants` row or a `users` row, exactly one of the two. That is designed when they are added.

## Open for other tickets

- Tables for Tasks, Bundles, Manifests, assets, Content, Content Versions, stimuliSources and stimuliSource Versions are in [versioning.md](versioning.md).
- Retry and buffering behaviour are in [reliability.md](reliability.md).
- How legacy Stroop data maps to these tables: [stroop-migration.md](stroop-migration.md).
