---
status: accepted
---

# No forks: Tasks and Content are linear named lines

Version numbers must not imply "newer is better" when alternates exist, and edits sometimes create alternatives instead of improvements. A Task is a named, linear line of Manifests, and a Content is a named, linear line of Content Versions, as is a stimuliSource of stimuliSource Versions. Within a line, a later version is a later version. A variant that differs enough to matter is a new Task, Content or stimuliSource with its own name, for example `stroop_counterbalanced`, and it may share the same Bundle. A revision of the same experience (new config, reworded Content, an updated stimuliSource, an added language) is a later Manifest in the same Task. A different experience is a new Task. There is no fork mechanism. A copy, such as an Organization starting from a published Content, carries an optional plain "copied from" note that has no behaviour attached.

## Considered Options

- **Forks as new lines linked by `forked_from`**: rejected as more machinery than the problem needs.

## Consequences

- "Update to latest" only moves a Step to a newer Manifest of the same Task.
- Deprecated versions stay in their line and are hidden from new Snapshots.
