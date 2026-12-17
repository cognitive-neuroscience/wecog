# wecog2.0 PRD

Status: draft from the PRD grilling ticket. Terms follow [GLOSSARY.md](../GLOSSARY.md).

## Problem

Axon and neuron deliver web-based cognitive Tasks, but the legacy platform cannot answer which exact code and content produced a data point, loses or duplicates data on retried uploads, times stimuli with `setTimeout` and `Date.now()`, and ties Tasks to Angular. wecog2.0 is a full rewrite in React, TypeScript and jsPsych with a TypeScript backend, built as a monorepo with types shared between client and server.

## Goals (in priority order)

1. **Provenance.** Every StepRun traces to an exact Manifest (which pins the Bundle, config, Content Version and stimuliSource Version), the stepLanguage it ran in, and its Study Snapshot.
2. **No lost or duplicated data.** Retried or concurrent uploads never overwrite or double-count Trials.
3. **Timing accuracy.** Timing is better than legacy, and raw timing data is logged so analysts choose their own exclusions.
4. **Framework-agnostic Tasks.** A Task is a Bundle plus Content and does not depend on the app's UI framework.
5. **Experience.** Clear flows and error states for Participants and Researchers.

When needs conflict, data integrity for the Researcher wins, then Participant experience, then administration convenience.

## Users

- **Participant**: completes the Steps of a Study. In v1 enters by link only.
- **Researcher**: builds and runs Studies within an Organization, as Organization Admin, Organization Member or Organization Guest. Analysts are Researchers using these roles.
- **Platform Administrator**: administers the whole platform.

## Participant entry

- A Participant arrives through a Study link and supplies an external id, such as a Prolific id.
- The external id is the Participant's identity within a Study. Entering the same id again resumes the Session where it left off.
- Password-account Participants are deferred to a later version.
- The external id is unauthenticated: anyone who knows it can resume that Session, and a mistyped id starts a new Participant. The Participant token limits what a browser can write but does not prove identity ([access.md](specs/access.md)). Reading ids from the entry link and signed entry links are open for the recruitment and entry work.

## Roadmap

- **v1**: administer the Stroop Task end to end and migrate Stroop participant data.
  - Participant flow: consent, info display, Stroop, completion with a completion code, and resuming from where the Participant left off.
  - Researcher login (email and password) with Organization roles and Study Members.
  - Creating a Study from existing Tasks.
  - Viewing and exporting data.
  - Compatibility of legacy Stroop data with the new data model.
  - Languages: English and French. Dutch follows when Dutch Content exists.
- **v2**: full parity with the legacy Tasks, along with the complete provenance model.
- **v3**: Researchers edit questionnaires and info displays through draft, publish and immutable Content Versions.
- **v4**: user data discovery through dashboards.

## Stroop parity (v1)

Parity means the same structure and pinned parameters, not the same bugs.

- Pinned: 15 practice trials and 60 main trials, fixation 1000 ms, maximum response time 2000 ms, feedback 500 ms, the same stimuli and keys.
- Not carried over: the timer starting before paint, `keypress` overwriting an earlier Trial's `submitted` time, and a timeout recorded as a flat 2000 ms response time.
- Open for the timing ticket: whether the 2:1 congruent ratio is deliberate, and what to do about the unused counterbalance groups.

## v1 success criteria

- A Participant can finish a Stroop Session end to end, and can continue from where they left off after leaving.
- Every StepRun traces to its Manifest and Study Snapshot.
- A dropped connection or a retried upload loses and duplicates no data.
- Legacy Stroop data fits the new data model, under a separate Stroop (legacy) Task with a placeholder Bundle, and every legacy StepRun is marked as assigned by migration ([stroop-migration.md](specs/stroop-migration.md)).

## Non-goals

- Tasks hosted on external platforms (SurveyMonkey, Pavlovia).
- Phones and tablets in v1. Participants must use a computer, and phones are blocked at entry ([ux-principles.md](specs/ux-principles.md)). Native mobile apps are not planned.
- Server-side rendering.
- Real-time dashboards before v4.
- Changing the lab's ethics protocol.
- Building the repo (a separate effort after the foundation docs are agreed).

## Scale assumptions

- Hundreds of Participants per Study.
- Potentially about a hundred Sessions running at once.
- A single self-hosted server with an off-server backup.
