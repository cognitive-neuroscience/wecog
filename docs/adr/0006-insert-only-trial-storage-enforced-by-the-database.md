---
status: accepted
---

# Trials are insert-only, with uniqueness enforced by the database

Legacy uploads were a read-modify-write on one row, so retries could lose or duplicate Trials. Trials are now insert-only rows keyed by StepRun, Block, Block attempt and Trial index, with the database enforcing uniqueness. A retried batch with identical content is ignored, and a duplicate key with different content is rejected and logged as an anomaly. The application's database role has no `UPDATE` or `DELETE` on the Trial and archive tables. Every event batch is also stored unchanged in an append-only archive.

## Considered Options

- **One row per run holding an array of Trials**: rejected, because that was the legacy design that lost provenance and allowed overwrites.
- **Soft delete**: rejected. Deletion under the ethics protocol is a privileged, audited operation by a separate database role, available to an Organization Admin for their own Organization's Studies and to the Platform Administrator anywhere. Details are in the access spec.

## Consequences

- A Participant who leaves mid-Block resumes the same StepRun and restarts that Block as a new attempt. The earlier partial Trials stay, and are treated as superseded by the later attempt.
- A new StepRun is created only for an explicit whole-Step restart that a Researcher allows.
- A Trial has a small common core of columns plus a JSON column for Task-specific fields.
