# wecog2.0

A platform for researchers to build and run studies made of web-based cognitive tasks, questionnaires and information displays, and to trace every recorded data point back to the exact code, content and language that produced it.

## Language

### Studies and steps

**Study**:
An ordered list of Steps that a Researcher runs with Participants.
_Avoid_: Experiment, project

**Step**:
An item in a Study's list. It pins one Manifest, plus optionally a narrower set of allowed languages and other per-Step metadata.
_Avoid_: Unit, StudyTask, study item, component, playable

**Study Snapshot**:
An immutable frozen copy of a Study that pins the exact Manifest and allowed languages of every Step.
_Avoid_: Release, study copy

### Code and content

**Host**:
The platform application that mounts a Task, owns all server communication for it, and sits outside its container.
_Avoid_: Shell, player, wrapper

**Task Kit**:
The shared package every Task uses for timing, recording Trials, finishing Blocks, the seed and its context, so Tasks hold no saving logic of their own.
_Avoid_: SDK, helper library

**Session Client**:
The plain TypeScript code in the Host that buffers, sends and confirms a StepRun's data and reports its state to the interface.
_Avoid_: Uploader, sync service

**Task**:
A named, linear line of Manifests: the code-defined experience a Step runs, such as Stroop, a questionnaire, an info display or a consent form. A variant that differs enough to matter is a new Task with its own name.
_Avoid_: Experiment, game, questionnaire/info display/consent as separate kinds

**Bundle**:
The immutable built artifact of one version of a Task's code.
_Avoid_: Build, package, renderer

**Manifest**:
The immutable, hashed pinning of everything a Task needs: one Bundle, one config, one Content Version and, if the Task takes one, one stimuliSource Version. It is one version of a Task and its provenance. A Step pins a Task by its Manifest.
_Avoid_: Task Version, metadata

**Content**:
A named, linear line of Content Versions: the instructions, questionnaire items, translations and other participant-facing text of a Task, as opposed to its code, config or stimuli.
_Avoid_: Metadata, config, copy

**Content Version**:
One version of a Content. It moves from draft to published, after which it is immutable. A Manifest pins one.
_Avoid_: Revision, edit

**stimuliSource**:
A named, linear line of stimuliSource Versions: the base data a Task draws its stimuli from, such as a list of activities, plus any mapping from a counterbalance condition to a pool. The Task picks and orders stimuli from it using the seed and counterbalance condition. Optional for a Task.
_Avoid_: Stimulus list, content, config

**stimuliSource Version**:
One version of a stimuliSource. It moves from draft to published, after which it is immutable. A Manifest pins one.
_Avoid_: Revision, edit

### Data

**Session**:
One Participant's pass through one Study Snapshot.
_Avoid_: Attempt, visit

**StepRun**:
One execution of one Step within a Session, with its own unique id. A retry of the same Step is a new StepRun.
_Avoid_: Run, upload, participant data

**Provenance Record**:
The immutable record, written by the server when a StepRun starts, of the exact Study Snapshot, Manifest, stepLanguage and conditions that produced it.
_Avoid_: Metadata, audit trail

**StepRun Event**:
A timestamped record of one interaction or environmental change during a StepRun, kept in that StepRun's append-only event log.
_Avoid_: Log line, telemetry

**Audit Log**:
The platform-wide append-only record of what Researchers and admins do, such as exports, deletions and Session moves. What Participants do goes in StepRun Events instead.
_Avoid_: System log, activity log

**Block**:
A named group of Trials inside a StepRun.
_Avoid_: Phase, section

**Trial**:
One stimulus-and-response event inside a StepRun.
_Avoid_: Row, item, event

### People

**Participant**:
A person who completes the Steps of a Study, identified within that Study by an external id. In v1 a Participant has no account, and the same person may also be a Researcher.
_Avoid_: Subject, user, guest, crowdsourced user

**External id**:
The id a Participant brings from outside the platform, such as a Prolific id, that identifies them within one Study.
_Avoid_: Username, participant id

**Researcher**:
A person with an account who builds and runs Studies as part of an Organization. A Researcher may also take part in a Study as a Participant.
_Avoid_: User, owner

**Organization**:
A group of Researchers who share Studies.
_Avoid_: Lab, team, group

**Study Member**:
A Researcher listed on a Study, who may edit it and access its data. An Organization Admin reaches every Study in the Organization without being listed.
_Avoid_: Collaborator, study owner

**Organization Admin**, **Organization Member**, **Organization Guest**:
The three roles a Researcher can hold within an Organization.
_Avoid_: Admin, member, guest (unqualified)

**Platform Administrator**:
An account with authority over the whole platform rather than any one Organization.
_Avoid_: Superuser, root

### Languages

**stepLanguage**:
The human language a StepRun's Content was presented in: the Participant's language if the Step supports it, otherwise one they picked from the Step's supported languages.
_Avoid_: Locale

**studyLanguage**:
The language a Study preselects for Participants when they enter. They may pick another.
_Avoid_: taskLanguage, locale

**interfaceLanguage**:
The human language of the platform's own interface text, independent of any stepLanguage.
_Avoid_: Locale, app language
