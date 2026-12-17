---
title: "Legacy model: axon + neuron"
label: wayfinder:research
ticket: ../tickets/05-research-legacy-model.md
---

# Legacy model: axon (Angular) and neuron (Go)

Read-only survey of the code as it stands. Every claim cites `file:line`. Where something is an inference rather than something the code states, it says so.

Path prefixes used below:

- `AX/` = `/Users/nicholaslee/WORK/sharplab/axon/src/app/`
- `NE/` = `/Users/nicholaslee/WORK/sharplab/go/src/github.com/cognitive-neuroscience/neuron/`
- `NE/src/` files are written as `NE/src/...`; SQL seeds are under `NE/populate-scripts/`.

One correction to the ticket wording: the task metadata JSON does not use `component` / `config` / `content`. The real keys are `taskConfig` and `metadata[]`, whose items are `{componentName, componentConfig}` (see section 2).

## 1. Entities

All tables are created at startup with `CREATE TABLE IF NOT EXISTS` (`NE/src/db/Migration.go:15-39`). There is no migration tool; the only column migration is a hand-written `ALTER` for `organizations.supported_langs` (`Migration.go:41-62`). Schema changes elsewhere are manual SQL.

| Entity                        | Table / model                      | Key fields                                                                                                                                                                           | Source                                                                                                         |
| ----------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Organization                  | `organizations`                    | `name`, `logo_path`, `supported_langs` JSON (default `['en','fr']`)                                                                                                                  | `NE/src/models/Organization.model.go:13-21`                                                                    |
| User (account holder)         | `users`                            | `email` unique, bcrypt `password`, `role` enum `ADMIN/PARTICIPANT/GUEST/ORGANIZATION_MEMBER`, `organization_id` nullable, `lang`, `change_password_required`                         | `NE/src/models/User.model.go:9-23`                                                                             |
| CrowdsourcedUser              | `crowdsourced_users`               | PK `(participant_id, study_id)`, `completion_code`, `lang`. `participant_id` is a free string supplied by the participant (Prolific/MTurk id). No email stored                       | `NE/src/models/User.model.go:25-35`; purpose comment `NE/src/controllers/CrowdSourcedUser.controller.go:13-15` |
| Task                          | `tasks`                            | `from_platform` enum `PSHARPLAB/SURVEYMONKEY/PAVLOVIA`, `task_type` enum `NAB/EXPERIMENTAL/QUESTIONNAIRE/CONSENT/INFO_DISPLAY`, `name`, `description`, `external_url`, `config` JSON | `NE/src/models/Task.model.go:16-27`                                                                            |
| Study                         | `studies`                          | `owner_id`, `internal_name`/`external_name`, `started`, `can_edit`, `consent` (FK to a `tasks` row), `deleted_at` (soft delete), `config` JSON, `snapshots` JSON                     | `NE/src/models/Study.model.go:9-27`                                                                            |
| StudyTask                     | `study_tasks`                      | PK `(study_id, task_order)`, `task_id`, per-study `config` JSON override                                                                                                             | `NE/src/models/StudyTask.model.go:5-15`                                                                        |
| StudyUser                     | `study_users`                      | PK `(user_id, study_id)`, `current_task_index`, `has_accepted_consent`, `due_date`, `completion_code`, `lang`, `data` JSON                                                           | `NE/src/models/StudyUser.model.go:9-24`                                                                        |
| ParticipantData               | `participant_data`                 | PK `(study_id, task_order, user_id)`, `participant_type` enum, `submitted_at`, `metadata` JSON object, `data` JSON array of trials                                                   | `NE/src/models/ParticipantData.model.go:17-29`                                                                 |
| FeedbackQuestionnaireResponse | `feedback_questionnaire_responses` | PK `(user_id, study_id)`; the table exists, but no route or controller references it (`NE/src/setup/Router.go:9-96` registers none)                                                  | `NE/src/models/FeedbackQuestionnaire.model.go:17-29`                                                           |

How they relate:

- A **Task** is "a thing within the study that the participant must do/see at a specific index (can be psych task, info slide, questionnaire, etc)" (`Task.model.go:12-15`). Tasks are reusable library rows; studies reference them through `study_tasks`.
- A **Study** is an ordered list of StudyTasks plus a consent Task (`Study.model.go:29-44`). The order is `task_order` (0-indexed; commit `e54e9c0 enh: keep tasks as 0 indexed` in axon history).
- Two participant kinds exist and are modelled by different tables. Account holders have a `users` row plus `study_users` progress. Crowdsourced participants have only `crowdsourced_users` and no server-side progress.
- `participant_data.user_id` is a `VARCHAR(255)`, so one column holds both the numeric account id (as a string) and the crowdsourced participant id (`ParticipantData.model.go:19`, comment at `NE/src/database/ParticipantData.database.go:91-92`). It has no foreign key to either user table; the only FK is `(study_id, task_order) -> study_tasks` with `ON UPDATE CASCADE` and no `ON DELETE` rule (`ParticipantData.model.go:27`).
- There is no "session", "run", or "block" entity. One `participant_data` row per (study, task order, user) holds every trial from every block of that task, in one JSON array.

Frontend mirrors of these types: `AX/models/Task.ts:4-12`, `StudyTask.ts:4-9`, `Study.ts:15-37`, `StudyUser.ts:4-14`, `User.ts:4-22`, `ParticipantData.ts:27-33` (`BaseParticipantData`) and the per-task trial interfaces that follow it (e.g. `StroopTaskData` at `ParticipantData.ts:35-42`).

Drift worth noting: `Platform.SURVEYMONKEY = 'SURVEYMONEKY'` (typo) at `AX/models/enums.ts:47`, while the DB enum is `"SURVEYMONKEY"` (`Task.model.go:19`).

## 2. Task metadata JSON

### Shape

Axon's type (`AX/pages/tasks/task-playables/task-player/task-player.component.ts:26-36`):

```ts
interface ComponentMetadata {
  componentName: ComponentName;
  componentConfig: any;
}
interface SharplabTaskConfig {
  taskConfig: { [key: string]: any }; // task-wide settings (e.g. counterBalanceGroups)
  metadata: ComponentMetadata[]; // ordered list of "steps"
}
```

A task is an ordered list of steps. Each step names a component and carries that component's config. For Stroop the list alternates generic `DISPLAYCOMPONENT` instruction screens with `STROOPCOMPONENT` blocks.

Concrete example, Stroop (`NE/populate-scripts/update/4-stroop.sql`):

- Task row fields: platform `PSHARPLAB`, type `NAB` (`4-stroop.sql:3-7`), `WHERE id = 4` (`4-stroop.sql:313`).
- `taskConfig.counterBalanceGroups = {"1":1,"2":2,"3":3,"4":4}` (`4-stroop.sql:9-16`).
- Step `DISPLAYCOMPONENT` with bilingual `title`/`sections[]` (`4-stroop.sql:19-75`). Text is `{en, fr}` objects.
- Practice block: `STROOPCOMPONENT`, `isPractice: true`, `maxResponseTime: 2000`, `durationFixationPresented: 1000`, `durationOfFeedback: 500`, `numTrials: 15`, `numCongruent: 8`, `stimuliConfig: {type: "generated", stimuli: null}` (`4-stroop.sql:186-203`).
- Real block: `STROOPCOMPONENT`, `isPractice: false`, `showFeedbackAfterEachTrial: false` (`4-stroop.sql:255-262`; the rest of the block is outside what I read).
- Final display step uses `"injection": "cached-string", "cacheKey": "stroop-total-score"` to show the score (`4-stroop.sql:281-289`). This is a cross-step data channel through `TaskPlayerState.setCacheValue` (`task-player.component.ts:49-55`, writer at `AX/pages/tasks/task-playables/stroop/stroop.component.ts:300`).

Components also embed environment-specific asset paths, for example `/assets/images/instructions/strooptask/...` (`4-stroop.sql:43`). So a config depends on files bundled with the axon build.

### Where it lives and how overrides work

1. Master copy: `tasks.config` (`Task.model.go:24`). Seeds and edits are raw SQL, one file per task in `NE/populate-scripts/update/` (about 90 files, `4-stroop.sql`, `11-demographics-questionnaire.sql`, ...). Those scripts do `UPDATE tasks SET ... WHERE id = N`, which mutates the shared definition in place.
2. Per-study override: `study_tasks.config` (`StudyTask.model.go:10`). Example "replace one task's metadata for one study instance" script: `NE/populate-scripts/overwrite-metadata-for-task.sql:1-4`. Axon picks the override if it is non-empty, else the task's config (`AX/services/task-manager.service.ts:166-168`).
3. Study snapshot: `studies.snapshots` is a JSON object keyed by RFC3339 timestamp. Each value is a list of `{taskOrder, fromPlatform, description, externalURL, taskType, name, id, config}` (`NE/src/services/Study.service.go:172-214`). The snapshot stores the effective config, which is the override if present, else the task's (`Study.service.go:200-204`).
4. Study-level config: `studies.config` holds `rerouteConfig` and an info-display config (`AX/models/Study.ts:26-32`). Rerouting is defined by `ReroutingConfig` (`Study.ts:7-13`); I did not trace its consumer.
5. Consent is itself a Task whose `config.metadata[0].componentConfig` is rendered directly (`AX/services/task-manager.service.ts:139-142`).

### Server treats it as opaque

Go stores `config` as `map[string]interface{}` and never validates it (`Task.model.go:10, 37, 42-72`). There is no schema, no version field, and no check that `componentName` exists. A bad config surfaces only when a participant hits that step (see section 5).

## 3. Task-manager and component-factory flow (axon)

Participants enter either as account holders (logged in, progress on server) or as crowdsourced users (progress only in memory). The flow:

1. **`TaskManagerService.initStudy(studyId, testMode)`** (`AX/services/task-manager.service.ts:82-132`)
   - Writes the study id to sessionStorage so a refresh can recover (`:85`).
   - Loads user state (`:86-88`). Account holders: loads `study_users`, throws if consent not accepted, and sets `_currentTaskIndex = studyUser.currentTaskIndex` (`:94-98`, `:92`). Crowdsourced or test mode: `_currentTaskIndex = 0` (`:99-101`). So crowdsourced participants cannot resume.
   - Fetches the study, then replaces `studyTasks` with the latest snapshot via `snapshotToStudyTasks` (`:105-110`).
   - Crowdsourced users additionally fetch the consent task and see consent first (`:111-113`, `:123`, `:138-147`).
2. **`snapshotToStudyTasks`** (`AX/services/utils.ts:4-36`) picks the newest snapshot by comparing date keys (`:5-16`). With no snapshots it falls back to the live `studyTasks` (`:18-19`). Snapshot-derived tasks get `config: {}` (`:33`), flattening the override into `task.config`. Which snapshot a participant ran is not recorded in the data they upload.
3. **`runStudy` / `_routeToTask`** (`task-manager.service.ts:134-136, 164-177`) navigate to a blank route, then to `playtask` with `{mode, metadata}` as router `state`. State is lost on refresh; the player then calls `initStudy` again (`task-player.component.ts:93-104`).
4. **`TaskPlayerComponent`** (`task-player.component.ts:80-292`)
   - Builds `TaskPlayerState` (`:38-69`): `userID`, `studyID`, `mode`, cache map, counterbalance data. In test mode the user is `'TEST'` and study `0` (`:119-122`).
   - Counterbalancing: if `taskConfig.counterBalanceGroups` has keys, it picks `counterbalanceNumber = getRandomNumber(1, n+1)` client-side with `Math.random` (`:129-136`; `AX/common/commonMethods.ts:20-22`). The choice is not persisted and, for Stroop, not written into the trial data (the only Stroop uses are `stroop.component.ts:66, 135`).
   - `renderStep` (`:167-191`) asks the factory for a component, calls `component.instance.configure(step, this.state)`, subscribes to `onComplete`, inserts the view, then calls `afterInit()`.
   - `handleOnComplete` (`:193-233`) uploads any `taskData` (actual mode only), optionally marks the task complete, then moves to the next or previous step.
   - `hasCompletedAllBlocks` (`:235-249`) decides "task complete" by checking whether any later step is a non-generic component. `GenericComponentsList` has only `DISPLAYCOMPONENT` and `SELECTOPTIONCOMPONENT` (`AX/services/component-factory.service.ts:66`). Completion is therefore inferred from step layout.
   - After the last step, `continueAhead` (`:266-278`) calls `taskManager.next()` for participants and test mode, or returns admins to the dashboard.
5. **`ComponentFactoryService`** (`component-factory.service.ts:99-122`)
   - `ComponentName` enum (`:30-64`): about 30 string names such as `STROOPCOMPONENT`, `QUESTIONNAIRECOMPONENT`.
   - `ComponentMap` is a hard-coded name to Angular class table (`:68-97`). Unknown names throw `"Component doesn't exist"` (`:111`). Several tasks reuse a class under two names (e.g. `RATINGCOMPONENT` and `RATINGCOMPONENTCOUNTERBALANCESHORT` both map to `RaterComponent`, `:93-94`).
   - Instances are built with `ComponentFactoryResolver` (`:116-120`), a deprecated Angular API (inference: the resolver is deprecated in Angular 13+; axon is on Angular 14 per the map notes).
6. **Playable contract** (`AX/pages/tasks/task-playables/playable.ts:5-19`): `onComplete: Subject<{navigation, taskData?, wasSkipped?}>`, `configure(metadata, config)`, `afterInit()`, `handleComplete`. The shared base class `AbstractBaseTaskComponent` (`base-task.ts:12-97`) provides a fixed lifecycle: init loader, `start`, `beginRound`, `handleRoundInteraction`, `completeRound`, `decideToRepeat`, `handleComplete`.
7. **`next()` and progress** (`task-manager.service.ts:227-284`)
   - Crowdsourced and test mode increment the in-memory index locally (`:236`).
   - Account holders increment through `setTaskAsComplete` (`:242-258`), which PATCHes `currentTaskIndex + 1` and swallows failures into `of(false)` (`:256`).
   - After the last task, crowdsourced users call `setComplete`, which gets a server-generated completion code (`:267-279`; server side `NE/src/services/CrowdSourcedUser.service.go:81`).

Coupling to note: playables are Angular components bound to the Angular DI container and `TaskPlayerState`. A task cannot run outside axon. The "framework-agnostic task implementation" goal on the map has no analogue here.

## 4. Data upload path and overwrite risk

### Client

- Every step that emits `taskData` triggers an upload at `onComplete` (`task-player.component.ts:201-204`). For Stroop that is once after the practice block and once after the real block, each as a separate POST.
- `ParticipantDataService.createParticipantData` POSTs `{userId, studyId, taskOrder, participantType, submittedAt, metadata, data}` to `/participantdata` (`AX/services/study-data.service.ts:18-39`). `metadata` is `{wasSkipped: true}` or `{}` (`task-player.component.ts:261`).
- `userId` is sent by the client: the account id from localStorage for account holders (`task-player.component.ts:254-256`), or the participant id held in `email` for crowdsourced users (`AX/services/user-state-service.ts:91-96`).
- The request has no idempotency key, no block id, no client sequence number, no retry, and no offline queue. A failed upload sets `ok=false` and routes to the error page (`task-player.component.ts:207-210`).
- Trial timestamps come from the client clock: `submitted: new Date().toISOString()` per trial (`stroop.component.ts:172`, `AX/services/timer.service.ts:38-40`).

### Server

`CreateParticipantData` (`NE/src/database/ParticipantData.database.go:21-88`):

1. Reads the existing row for `(studyId, userId, taskOrder)` (`:32`).
2. If not found, `INSERT`s a new row with `submitted_at = time.Now().UTC()` (`:33-52`).
3. If found, appends the new trials to the existing `data` array in Go memory (`:62-65`) and `UPDATE`s `metadata` and `data` (`:66-77`).
4. No transaction, no lock, no `SELECT ... FOR UPDATE`.

The controller binds the body and passes it straight through (`NE/src/controllers/ParticipantData.controller.go:13-23`); the service is a pass-through (`NE/src/services/ParticipantData.service.go:15-18`).

### Overwrite and loss risks (visible in the code)

| #   | Risk                                                                                                                                                                                                                                                                                                                                                                                                                          | Evidence                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| a   | **`metadata` is overwritten, not merged, on every append.** If block 1 uploads `{wasSkipped:true}` and block 2 uploads `{}`, the flag is lost; the reverse sets it on the whole row. The skip filter queries this field (`JSON_EXTRACT(metadata,'$.wasSkipped')`, `ParticipantData.database.go:169-171`), so analysis depends on it                                                                                           | `:66-73`, `AX/.../task-player.component.ts:261` |
| b   | **`submitted_at` is only set at first insert**, never updated on append. The row timestamp is first-block time; later blocks only have per-trial client times                                                                                                                                                                                                                                                                 | `:36-47` vs `:66-77`                            |
| c   | **Read-modify-write race.** Two concurrent POSTs for the same key (double click, retry after timeout, two tabs, or a refresh while a request is in flight) both read the same `data`; the second `UPDATE` overwrites the first and loses its trials. Two concurrent first inserts: one gets a PK violation and returns 500                                                                                                    | `:32-77`, PK at `ParticipantData.model.go:26`   |
| d   | **Not idempotent.** A retried or duplicated POST appends the same trials twice. A participant who refreshes mid-task restarts from the saved index (`task-player.component.ts:93-104`, `task-manager.service.ts:98`); blocks already uploaded stay in the row and the re-run appends again. Trial numbers restart per component instance (`stroop.component.ts:78, 165`), so duplicates are not detectable by `(trial)` alone | `:62-65`                                        |
| e   | **No run/attempt/block identity in the row.** Practice and real trials sit in one array, distinguished only by the trial field `isPractice` (`AX/models/ParticipantData.ts:31`)                                                                                                                                                                                                                                               | schema `ParticipantData.model.go:17-29`         |
| f   | **Panics are swallowed and return a zero status.** `defer recover()` logs and the function returns the zero `HTTPStatus` (`:24-28`), and the controller does `e.JSON(httpStatus.Status, ...)` (`controller :22`). A status of 0 is not a valid HTTP code (inference about echo/net/http behaviour; not exercised)                                                                                                             | `:24-28`                                        |
| g   | **Client can write for any user.** `userId`, `studyId` and `taskOrder` come from the body, not the JWT `id` set in middleware (`NE/src/setup/Server.go:124`); casbin only checks the role (see section 5)                                                                                                                                                                                                                     | `controller :17-21`, `Server.go:129-152`        |
| h   | **Full payload is logged** with `Printf("%+v", participantData)`, including every trial (`database.go:22-23`), despite a commit titled "removed verbose logging" (`git log` on that file: `1288dc1`). The comment at `:84-85` says to uncomment for more logging, but `:23` already prints it                                                                                                                                 | `:22-23`                                        |
| i   | **Study task re-save deletes `study_tasks` rows** (`NE/src/database/Study.Database.go:221`). With the FK from `participant_data` and no `ON DELETE` rule, this fails once data exists (inference: MySQL default `RESTRICT`). The guard is `can_edit`, and the service reads `study.CanEdit` from the client body (`NE/src/services/Study.service.go:124`), not from the DB row (`:119-122` sets it only when `Started`)       | cited lines                                     |
| j   | Reordering `task_order` would silently re-key participant data because `task_order` is part of the PK and the FK cascades updates (`ParticipantData.model.go:26-27`). Only the `can_edit` flag prevents it                                                                                                                                                                                                                    | same                                            |

Server-side progress guard: `UpdateStudyUser` allows the index to move only if a `participant_data` row exists for the current index (`NE/src/services/StudyUser.service.go:91-96, 108-125`). Two weaknesses: it checks for existence of any row, so one uploaded block passes even if later blocks are not finished; and when it allows the change it ignores the client's number and sets `index + 1` (`:95`). Crowdsourced progress has no server check at all (the TODO at `CrowdSourcedUser.service.go:79` says as much).

## 5. Roles and casbin

### Roles

Four DB roles (`User.model.go:16`) plus a synthetic `NONE` for unauthenticated requests (`NE/src/common/SharedVars.go:4-9`). Crowdsourced participants are issued a JWT with `Role = PARTICIPANT`, `UserID = participantId`, empty email (`CrowdSourcedUser.controller.go:46`).

### Authn

- JWT HS256, 72 hour expiry (`NE/src/services/Token.service.go:16-30`), in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie `token` (`NE/src/common/Helpers.go:17-39`). The crowdsourced controller builds its own cookie inline (`CrowdSourcedUser.controller.go:52-56`).
- Dev fallback secret is the literal `"neuron"` if `NEURON_SECRET` is unset (`Token.service.go:59-66`).
- `validateCookieMiddleware` parses the cookie and stores `role`, `email`, `id`, `path`, `method` on the context; failures become role `NONE` (`NE/src/setup/Server.go:91-127`).
- CSRF is double-submit via echo's CSRF middleware (`Server.go:35-37`), with axon copying the cookie into `X-CSRF-TOKEN` (`AX/interceptors/csrf.interceptor.ts:9-16`). Rate limit is 50 req/s per echo's in-memory store (`Server.go:77`). CORS allows only `https://wecog.research.mcgill.ca` (`Server.go:80-82`).

### Authz (casbin)

- Model: plain `sub, obj, act` with `keyMatch`, `keyMatch3`, `keyMatch4` on the object, `*` as wildcard subject (`NE/casbin/casbin_auth_model.conf:1-11`).
- Policy: one CSV line per (role, route template, method) in `NE/casbin/casbin_auth_policy.csv:1-78`, with `{param}` path templates. Enforcement is a middleware that calls `enforcer.Enforce(role, path, method)` and returns 403 on deny (`Server.go:62, 129-152`).
- Loaded once at startup from `CASBIN_PATH`, so policy changes need a restart (`Server.go:50-61, 155-160`).
- Casbin is **route-level only**. Object-level rules (who owns which study, same organization, own user id) are hand-written in services and are uneven:
  - Study update/archive: owner or `ADMIN` (`Study.service.go:86-89, 159-162`).
  - Study list: user's org must equal requested org (`Study.service.go:63-65`).
  - Participant data by task: same-org check (`ParticipantData.service.go:47`); the filtered endpoint allows `ADMIN` and `ORGANIZATION_MEMBER` across orgs (`ParticipantData.service.go:81`). The two endpoints disagree.
  - `user.Organization.ID` is dereferenced where `Organization` is a nullable pointer (`User.model.go:41`, populated only when `organization_id` is valid, `NE/src/database/User.database.go:99-111`). A user without an organization would panic at `ParticipantData.service.go:47` (inference; the panic would be caught by echo's recover middleware, `Server.go:71-74`).
  - `PATCH /studies/{id}/snapshot` is allowed for `ADMIN` and `ORGANIZATION_MEMBER` (`casbin_auth_policy.csv:49-50`) and the service takes only the study id, with no owner or org check (`Study.service.go:172-181`; controller `Study.controller.go:143-153`).
  - `PATCH /studyusers/{userId}/{studyId}` is allowed for every role (`policy:20-23`), and the service compares only the path against the body, not against the caller's id (`StudyUser.service.go:74-77`). Any logged-in user can modify another user's study progress fields (inference from the absence of a check).
  - `GET /studies/{id}` is open to everyone including unauthenticated callers (`policy:46`). Owner PII is scrubbed (`Study.service.go:34-38`) but the full study including task configs is returned, which crowdsourced entry relies on.
- `GUEST` is documented in the frontend as "access to admin views but cannot make any calls to backend" (`AX/models/enums.ts:60`), yet policy grants GUEST `PATCH /users/{id}`, `POST /participantdata`, `POST/PATCH /studyusers` (`policy:11, 16, 22, 26, 32`). Docs and policy disagree.
- Frontend guards duplicate role checks in the UI (`AX/guards/CanActivateRouteGuard.ts:18-45`). `StudyRouteGuard` is a stub that always returns true; its real logic is commented out (`AX/guards/StudyRouteGuard.ts:27-42`).
- No audit log: no table records who changed a study, task or role. The only trail is the app log file (`NE/src/logger/Logger.go:29-53`).

## 6. Timing mechanisms

Everything below is browser JavaScript timing in the Angular zone; nothing is measured with a high-resolution or frame-aligned clock.

- **Clock**: `TimerService` is a root singleton storing `Date.now()` (`AX/services/timer.service.ts:6-36`). Wall clock, millisecond resolution, not monotonic. One timer instance is shared by the whole app, so overlapping uses would clash. `stopTimerAndGetTime` returns `0` and only `console.error`s if the timer is unset (`:20-24`), so a bad measurement becomes a plausible-looking RT of 0. The check `!this.timer` is falsy-based.
- **No high-resolution APIs**: a grep for `performance.now`, `requestAnimationFrame` and `.timeStamp` across `AX/**/*.ts` (excluding specs) returned nothing. Roughly 18 `Date.now`/`new Date()` uses exist under `AX/pages/tasks/`, and 19 playable components use `setTimeout`/`wait` (counts from grep; I did not review each).
- **Input events**: 13 task `@HostListener('window:...')` handlers plus 2 `document:` ones (grep over `AX/pages/tasks`). Stroop uses `window:keypress` (`stroop.component.ts:218`), a deprecated event. RT is `Date.now() - startTimer` measured when the Angular handler runs, not from the event's own timestamp (`:227`).
- **Stimulus onset vs timer start (Stroop)**: `startTimer()` runs at `:183`, then `showStimulus = true` at `:184`. Angular only paints after change detection, so the clock starts before the stimulus is on screen. The max-response `setTimeout` is registered even earlier, at `:177`, so its effective window is shorter than the configured 2000 ms by an uncontrolled amount (`maxResponseTime: 2000` at `4-stroop.sql:188-189`). Timeouts then record `responseTime = maxResponseTime` as a constant (`stroop.component.ts:248`), not a measurement.
- **Delays**: fixation, feedback and inter-trial delays are `await wait(ms)`, a `setTimeout` promise (`AX/common/commonMethods.ts:77-83`; Stroop at `:157, 283, 305`). Timer throttling in background tabs, and event-loop jitter, are not handled.
- **Hard-coded delays outside config**: every block start shows a 2000 ms loader as "fixation" and every block end shows 1000 ms (`AX/pages/tasks/task-playables/base-task.ts:22-23, 32-38, 65-71`).
- **`submitted` field semantics are mixed**: set at trial creation (`stroop.component.ts:172`) and overwritten on every handled key event, including invalid keys, when a trial exists (`:220-221`). It is neither stimulus onset nor response time.
- **Randomness**: stimuli (`stimuliConfig.type = "generated"`, `4-stroop.sql:199-202`) are produced client-side by `DataGenerationService.generateStroopStimuli` (`AX/services/data-generation/data-generation.service.ts:451`), unseeded, and the generated list is not saved; only the per-trial outcome is. (I did not read the generator body.)
- **Server time**: `submitted_at` uses server `time.Now().UTC()` (`ParticipantData.database.go:46`), while trial times use client time, so the two clocks are mixed in one row.
- **Loader hides timing cost**: a global loader shows during upload (`task-player.component.ts:202`), inflating inter-block time with network latency; no record of this is kept.

## 7. Error handling

### Frontend

- Global `ErrorHandler` replacement: any uncaught error navigates to `/task-error` with study/task/user ids and a trimmed message, then reports to Sentry in production (`AX/CustomErrorHandler.ts:24-60`; registered `AX/app.module.ts:99-100`). A special case detects a failing `/api/auth/csrf` as "server not responding" (`CustomErrorHandler.ts:28-43`).
- `TaskManagerService.handleErr` also calls `Sentry.captureException` and navigates to the same page (`task-manager.service.ts:149-160`). It is the only direct Sentry call in the app (grep).
- `renderStep` wraps component creation in try/catch and navigates to `/task-error` but does not log, report or surface the exception itself (`task-player.component.ts:183-190`). It also dereferences `this.taskManager.study.id`, which would itself throw in contexts where no study is loaded (inference: test mode with a task opened from the admin dashboard).
- HTTP interceptor: a 401 (except "password is incorrect") shows a snackbar, clears services and redirects to login, then swallows the error with `EMPTY` (`AX/interceptors/error.interceptor.ts:19-42`). A 401 during an upload therefore stops the stream silently: the subscriber's `next`/`error` never fires and the loader flag cleanup in `.add()` may not run (inference from RxJS `EMPTY` semantics). The participant loses the block they just finished.
- Error page offers a copyable string `User ID / Study ID / Task Index / stack` for the participant to send to the lab (`AX/pages/error-page/error-page.component.ts:22-25`). There is no retry and no auto-save of in-flight data.
- Components validate required config with `throwErrIfNotDefined` and rethrow a generic `'values not defined, cannot start study'` (`stroop.component.ts:112-125`), discarding which key was missing.
- Sentry setup: DSN hard-coded in source, replay at `maskAllText: false` (`/Users/nicholaslee/WORK/sharplab/axon/src/main.ts:8-23`). Replays may capture participant-visible content; flagged for the privacy and reliability tickets (inference about content, the config itself is cited).
- `setTaskAsComplete` swallows errors to `false` (`task-manager.service.ts:256`), which the player then reports as "Error uploading data" even if the upload succeeded and only the progress PATCH failed (`task-player.component.ts:204-209`). The data is saved but the participant sees an error and the index is not advanced.

### Backend

- Convention: every layer returns `models.HTTPStatus{Status, Message}` instead of Go errors (`NE/src/models/HttpStatusError.model.go`; used throughout, e.g. `ParticipantData.database.go:21`). Callers branch on `common.HTTPRequestIsSuccessful`. Error cause strings are logged, not returned.
- Many repository functions install `defer recover()` that log and return zero values (e.g. `ParticipantData.database.go:24-28`, `Study.Database.go:25-29, 98-102`). The recover messages are copy-pasted and wrong in places ("getting the study by id" inside `CreateStudy`, `Study.Database.go:27`).
- Input parse failures return 500 instead of 400 (`ParticipantData.service.go:26-29`, `Study.service.go:27-31`).
- Transaction handling bugs: `CreateStudy` returns without `Rollback` when creating a study task fails (`Study.Database.go:78-82`); `UpdateStudy` does the same on a mismatched study id (`:227-231`). `UpdateStudy` also runs the superficial update outside the transaction before deleting and reinserting tasks (`:209-211`), so a failure leaves a half-applied study.
- `GetStudyById` checks `httpStatus` instead of `getTasksHttpStatus` after loading tasks, so a task-load failure is ignored (`Study.Database.go:136-139`).
- `SnapshotStudyByStudyId` ignores the result of its write and always returns 200 (`Study.service.go:209-213`), and it relies on map aliasing between `updatedSnapshot` and `retrievedStudy.Snapshots` to persist (`:186, 208-209`). Snapshots are keyed by second-resolution timestamp (`:188`), so two in the same second collide.
- Logging goes to a file plus stdout with three `log.Logger`s (`Logger.go:19-27`), no request ids, no structured fields. A sample `axon.log` sits in the repo directory (`NE/axon.log`).
- Frontend-triggered snapshot is a separate request from the activation PATCH, so activation can succeed with a stale snapshot if the first fails (`AX/pages/admin/admin-dashboard/studies/view-studies/view-studies.component.ts:158-169`: `takeSnapshot` then `updateStudy`).

## 8. Pain-point summary (for downstream tickets)

| Area          | Finding                                                                                                                                                                              | Section |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| Upload        | Append-with-overwrite on a single JSON row; metadata overwritten; no idempotency; race window; no run/block identity                                                                 | 4       |
| Provenance    | Task rows mutate in place via SQL scripts; snapshot is the only version record; participant rows do not record which snapshot, code build, counterbalance group or stimuli were used | 2, 3, 4 |
| Task coupling | Task logic lives in Angular components bound to DI and a hard-coded name map; config is opaque JSON with no schema or version                                                        | 2, 3    |
| Timing        | `Date.now` and `setTimeout` only; timer starts before paint; timeout RT is a constant; fixed loader delays; mixed client/server clocks                                               | 6       |
| Errors        | One error page, swallowed 401s, generic messages, no retry or local buffering, panics recovered to zero values                                                                       | 7       |
| Access        | Route-level casbin plus uneven object-level checks; client-supplied user ids; stubbed route guard; no audit                                                                          | 5       |
| Resume        | Crowdsourced participants cannot resume; account-holder progress trusts "any row exists"                                                                                             | 3, 4    |

## 9. Not covered / unverified

- I read Stroop end to end, plus the shared player, base class, factory, manager, services and the Go layers. I did not read the other ~25 playables, the questionnaire and info-display components, `DataGenerationService`, the admin study editor or `json-editor`, or the consent and registration UI. Statements about "all components" are limited to what the greps show.
- No code was run. Statements marked "inference" are reasoned from the code, not observed.
- I did not inspect any production database, so real row counts, actual JSON shapes in `participant_data.data`, and whether the can-edit/DELETE failure occurs in practice are untested.
- I did not review `NE/src/services/User.service.go` or the organization services beyond the model and lookups cited.
