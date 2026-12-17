# tools

Scripts that run outside the apps: `release` builds a Task's Bundle and uploads it, and `migrate-stroop` moves the legacy Stroop data in. None exist yet. Add each as `tools/<name>`. The workspace already picks up `tools/*`.

## Applies

ADRs 0007, 0012, 0018. Specs: versioning, stroop-migration.

## Do not

- Write migrated data with any database role but `migrator`.
