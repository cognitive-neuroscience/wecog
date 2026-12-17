# Versioning spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0012](../adr/0012-manifest-pins-everything-a-task-needs.md), [ADR 0008](../adr/0008-content-lives-in-the-database.md), [ADR 0009](../adr/0009-no-forks-variants-are-new-named-lines.md), [ADR 0001](../adr/0001-server-written-provenance-record-per-steprun.md). Columns are conceptual.

## Code: Bundles

- Every Task is its own package in the monorepo, released by a per-Task git tag such as `stroop@1.2.0`.
- The tag is a label. The commit hash and the Bundle hash are what identify the code.
- A Bundle is built from a tagged, clean commit only. Development builds cannot be released.
- A Bundle declares a schema for its config and for its Block state, the version of the Content schema it expects and, if it takes one, the version of the stimuliSource schema it expects.
- Large assets (images and similar) are stored once, named by their hash, and shared across versions. A Bundle refers to its assets by hash.

## Release process

- A release is one scripted command: build the Bundle, compute the hashes, and upload the Bundle and its assets to the platform through an authenticated API.
- The platform verifies the hashes and stores everything immutably. Re-uploading a tag with different content is rejected.
- There are no manual-only steps, so a GitHub Action or a backend trigger can run the same command and API later. That integration is not part of v1.
- Bundles are built locally, so v1 has no signing. Verification is hash recomputation.

## Manifests

A Manifest pins everything a Task needs: one Bundle, one immutable config JSON, one published Content Version and, optionally, one published stimuliSource Version, under a Task name. The Task can be built from the Manifest alone, and the Manifest is the Task's provenance. It is created by a separate authenticated action. The platform validates the config, the Content Version and the stimuliSource Version against the schemas the Bundle declares, as one check. It contains:

| Field                                        | Answers                                    |
| -------------------------------------------- | ------------------------------------------ |
| Task name and version number                 | Which line, and which version in it        |
| Commit and Bundle hash (via the Bundle)      | Exactly which code ran                     |
| Config JSON and config hash                  | Which parameters                           |
| Content Version (id and hash)                | Which instructions, items and translations |
| stimuliSource Version (id and hash), or none | Which base stimuli data                    |
| Manifest hash                                | One hash over the four hashes above        |
| Asset list (path, hash, size)                | Which images                               |
| Shared package and runtime versions          | Which libraries                            |
| Built at, built by                           | Who released it and when                   |

A Task is a named, linear line of Manifests. One Bundle can back many Manifests, including Manifests under different Task names, and one Content Version or stimuliSource Version can be pinned by many Manifests. A change to any pinned part is a new Manifest.

## Content

- A Content is a named line of Content Versions that conforms to one Task's Content schema, with an optional owner Organization. With no owner it is platform-provided.
- A Content has at most one editable draft. Publishing makes an immutable Content Version with a number and a hash. A published version is only changed by starting a new draft.
- One Content Version holds the text for all languages. Publishing validates it against the Task's Content schema.
- v1 has no editor. Stroop's first English and French Content is loaded once by a bootstrap import command that creates Content Version 1 as published. After that the database is the source of truth. v3 adds the editing UI on the same tables.
- Adding a language means a new Content Version, and so a new Manifest.

## stimuliSource

- A stimuliSource is a named line of stimuliSource Versions that conforms to one Task's stimuliSource schema, with an optional owner Organization. It follows the same draft, publish and hash lifecycle as Content, and is stored in the database.
- It holds the base data stimuli are drawn from, and any mapping from a counterbalance condition to a pool. It holds no instructions.
- It is optional. Consent forms and info displays have none.
- Content and stimuliSource are separate lines, so a revision of one does not touch the other. A Manifest pins one version of each.
- Stroop's current stimuli are loaded by the same kind of one-time bootstrap import if Stroop uses one.

## Variants

There are no forks. A variant is a new, separately named Task, Content or stimuliSource, and it may share a Bundle. A revision of the same experience is a later Manifest in the same Task. A copy may carry an informational "copied from" note. Within a line, a later version is simply later.

## Pinning and Study Snapshots

- A Study's draft Steps pin an exact Manifest and, optionally, a narrower set of allowed languages (ADR 0022). Content and stimuliSource come through the Manifest. There are no "latest" references.
- The UI offers "update to latest" as an explicit action, and it only moves a Step to a later Manifest of the same Task.
- Publishing the draft creates a Study Snapshot after checking that every pinned Manifest is active and each Step allows at least one language with text in the Manifest's Content Version, and no language without text.

## Deprecation

- A Manifest, Content Version or stimuliSource Version is never deleted while anything refers to it.
- It can be marked deprecated, with a note. A deprecated Content Version or stimuliSource Version can't be pinned by a new Manifest. A deprecated Manifest is hidden from new Snapshots.
- Snapshots that already pin one show a warning, and existing data keeps its provenance.

## Tables added to the data model

- `tasks`: name (unique), description.
- `bundles`: hash (unique), source tag, commit, built_at, built_by, config schema, Content schema version, stimuliSource schema version (empty if none), shared package and runtime versions, releasable flag, placeholder flag. Immutable. A placeholder Bundle holds no code and exists only for migrated legacy data (ADR 0018). Its Manifests can never be pinned by a new Study Snapshot.
- `assets` and `bundle_assets`: asset hash, size, type, and (Bundle, path, asset hash).
- `manifests`: `task_id`, version number, `bundle_id`, config JSON, config hash, `content_version_id`, `stimuli_source_version_id` (nullable), manifest hash, status (active or deprecated), notes. Immutable except status and notes.
- `contents`: `task_id`, optional `organization_id`, name, optional copied-from reference.
- `content_versions`: `content_id`, version number, status (draft, published or deprecated), body JSON for all languages, hash, notes, created_by, published_at.
- `stimuli_sources`: `task_id`, optional `organization_id`, name, optional copied-from reference.
- `stimuli_source_versions`: `stimuli_source_id`, version number, status (draft, published or deprecated), body JSON, hash, notes, created_by, published_at.

## Open for other tickets

- Bundles and assets are stored on the server's disk, named by hash, and served with "never changes" caching ([architecture.md](../architecture.md)). The CI trigger is later operations work.
- Who may create Manifests, publish Content or stimuliSource Versions, or deprecate versions: the Platform Administrator in v1 ([access.md](access.md)). Organizations doing this waits for the v3 editor.
- A shortcut for creating a Manifest by swapping one pinned part: later, once real editing patterns are known.
- The editor and the copy action: v3.
