# Stroop task as implemented in axon and neuron (legacy)

Raw material for the parity spec. Source of truth is the legacy code, read-only. Every claim cites `file:line`.

Path shorthand (all absolute roots, legacy repos untouched):

- `AX` = `/Users/nicholaslee/WORK/sharplab/axon/src`
- `NE` = `/Users/nicholaslee/WORK/sharplab/go/src/github.com/cognitive-neuroscience/neuron`

Not verified: the live production database. Everything below is read from code and the `populate-scripts` SQL. Per-study overrides of task config exist as a mechanism (`study_tasks.config`, `NE/src/models/StudyTask.model.go:6-14`, `NE/populate-scripts/overwrite-metadata-for-task.sql:1-2`), and none of the overrides in the repo touch Stroop (the two `WHERE` clauses at `overwrite-metadata-for-task.sql:553,625` target task ids 43 and 49). Whether any studies in the real DB carry a Stroop override cannot be determined from the repo.

## 0. Headline findings and traps for parity

1. **Two divergent copies of the Stroop config exist. The SQL one is canonical; the axon ones are stale.**
   - Canonical: `NE/populate-scripts/update/4-stroop.sql:2-313` (an `UPDATE tasks ... WHERE id = 4`). Uses keys `taskConfig` / `metadata[].componentName` / `componentConfig` and bilingual `{en, fr}` text. This matches what the player reads (`AX/app/pages/tasks/task-playables/task-player/task-player.component.ts:26-36,129,141,171`).
   - Stale: `AX/app/pages/tasks/task-playables/stroop/stroop-layout.metadata.ts:3-213` and `AX/assets/legacy/defaultTaskMetadata/stroop-layout.metadata.json` (213 lines). They use the old keys `config` / `component` / `content` / `config` (e.g. `stroop-layout.metadata.ts:5,14,15,128`) that the current player never reads, English only, and different numbers (main block 120 trials, no `numCongruent`; `stroop-layout.metadata.ts:186`; json `:178`). The legacy cache key there is `"total-score"` (`stroop-layout.metadata.ts:201`) but the component writes `"stroop-total-score"` (`stroop.component.ts:36-38,300`), so the stale file would show a blank score. Treat the axon metadata files as dead.
2. **Real structure (canonical SQL): practice 15 trials (8 congruent), main 60 trials (40 congruent), so the main block is 66.7% congruent, not balanced.** (`4-stroop.sql:195-196,264-265`)
3. **Counterbalancing is declared but inert.** Four groups are configured and one is drawn at random per run, but the Stroop component stores it and never uses it. Nothing about it is persisted.
4. **Each block is uploaded separately but lands in one DB row**, so a run's `data` is a concatenated array of 15 practice + 60 main trial objects, told apart only by `isPractice`.
5. **Timing is wall-clock `setTimeout`/`Date.now()` in the Angular zone, not frame-synchronised.** RT start is captured before the stimulus is rendered (see 3.3). The timeout RT is recorded as the constant 2000, not measured.
6. **The `keypress` handler mutates the previous trial's `submitted` timestamp on any key event**, valid or not (see 5.2).

## 1. Structure: blocks, trials, counts

Task row: `tasks.id = 4`, name "Stroop Task", `from_platform = PSHARPLAB`, `task_type = NAB` (`NE/populate-scripts/update/4-stroop.sql:2-7`; also seeded at `NE/populate-scripts/initial-populate.sql:36-45` with empty `'{}'` config, later replaced). Table shape: `NE/src/models/Task.model.go:17-26`.

Step sequence (`metadata[]` in `4-stroop.sql:17-311`), rendered in order by the task player (`task-player.component.ts:141-165`). Each step is a fresh component instance (`AX/app/services/component-factory.service.ts:105-117`), so per-instance state such as the trial counter resets per block.

| #   | Step                                            | Lines in 4-stroop.sql | Notes                                                  |
| --- | ----------------------------------------------- | --------------------- | ------------------------------------------------------ |
| 1   | Display: "Welcome to the Stroop Task"           | 18-75                 | Previous disabled, Next enabled                        |
| 2   | Display: "Here are some examples:"              | 76-140                | Both buttons enabled                                   |
| 3   | Display: "Practice Round"                       | 141-184               | `isStart: true` (button reads START), previous enabled |
| 4   | **STROOPCOMPONENT practice**                    | 185-202               | `isPractice: true`                                     |
| 5   | Display: "Practice round is now complete!"      | 203-253               | `isStart: true`, previous disabled                     |
| 6   | **STROOPCOMPONENT main**                        | 254-271               | `isPractice: false`                                    |
| 7   | Display: "Congratulations!" with injected score | 272-310               | previous disabled, Next enabled                        |

Block configs (`componentConfig`), canonical:

| Param                            | Practice                             | Main  | Source                 |
| -------------------------------- | ------------------------------------ | ----- | ---------------------- |
| `isPractice`                     | true                                 | false | `4-stroop.sql:188,257` |
| `numTrials`                      | 15                                   | 60    | `:195,264`             |
| `numCongruent`                   | 8                                    | 40    | `:196,265`             |
| `maxResponseTime` (ms)           | 2000                                 | 2000  | `:189,258`             |
| `interTrialDelay` (ms)           | 0                                    | 0     | `:190,259`             |
| `showFeedbackAfterEachTrial`     | true                                 | false | `:191,260`             |
| `showScoreAfterEachTrial`        | false                                | false | `:192,261`             |
| `durationOfFeedback` (ms)        | 500                                  | 500   | `:193,262`             |
| `durationFixationPresented` (ms) | 1000                                 | 1000  | `:194,263`             |
| `stimuliConfig`                  | `{type: "generated", stimuli: null}` | same  | `:197-200,266-269`     |

- No accuracy gate and no repeat of the practice block: the practice block runs once, then the flow advances unconditionally (`4-stroop.sql:185-253`; `stroop.component.ts:291-310`).
- Required config: `numTrials` and `maxResponseTime`; if either is null/undefined `configure` throws and the player navigates to `/task-error` (`stroop.component.ts:114-125`, `task-player.component.ts:183-189`). Defaults for the rest: `isPractice=false`, fixation 0, ITI 0, feedback flags false, feedback duration 0, `numCongruent = numTrials/2` (`stroop.component.ts:127-133`). Component config interface: `:17-34`.
- Hardcoded stimuli are supported in code (`stimuliConfig.type === HARDCODED` uses `stimuli` as given, `stroop.component.ts:137-138`) but no Stroop config uses it.

## 2. Stimuli and generation

- Word set and ink set: red, blue, green (`AX/app/services/data-generation/data-generation.service.ts:484-495`, `getNewColor`; header comment `stroop.component.ts:46-52`). Stimulus model: `{color, congruent, word}` (`AX/app/services/data-generation/stimuli-models.ts:47-51`).
- Generation (`data-generation.service.ts:451-482`, `generateStroopStimuli(numTrials, numCongruent)`):
  - Throws if `numTrials < numCongruent` (`:452`).
  - Picks `numCongruent` distinct random indices in `[0, numTrials)` as congruent trials via rejection sampling (`:455`; helper `AX/app/common/commonMethods.ts:7-17`).
  - Each trial's ink colour is drawn independently and uniformly from the 3 colours (`:458`, `getNewColor` uses `Math.floor(Math.random()*3)`, `commonMethods.ts:20-22`). So the colour sequence is i.i.d.; there is no balancing of colours or of colour-word pairs, and no constraint on repeats or run lengths.
  - Congruent: word = colour. Incongruent: word is redrawn uniformly until it differs from the colour (`:461-478`).
  - Stimuli are generated once per block in `start()` (`stroop.component.ts:141-150`); a new random sequence per participant and per block. No seed is stored.
- Rendering (`AX/app/pages/tasks/task-playables/stroop/stroop.component.html:3-9`): word text uppercased via CSS, `font-size: 65px`, inline CSS colour `red`/`blue`/`green` (the literal CSS colour names, from `stimulus.color`, `stroop.component.ts:188-191`). Fixation: Material icon `add` at 60px (`html:11-13`).
- French display: word translated `red→rouge`, `blue→bleu`, `green→vert` (`stroop.component.ts:84-88,209-216`). Only `fr` is mapped; for any other language (including `nl`, which exists in `AX/app/models/enums.ts:74-79`) the English word is shown.
- Layout wrapper classes (`container-fluid wrapper task-text flex-column-center`, `html:1-2`); stylesheet `stroop.component.scss` exists but was not material to the spec.

## 3. Trial flow and pinned timing

Task lifecycle is in the base class (`AX/app/pages/tasks/task-playables/base-task.ts:29-71`).

### 3.1 Block lifecycle

1. On init: loader shown for **2000 ms** (`showLoaderOnInitDuration = 2000`, `base-task.ts:22,32-39`), then `start()`.
2. `start()` generates stimuli (if not hardcoded), resets `taskData=[]` and `currentStimuliIndex=0` (`stroop.component.ts:141-150`), then `beginRound()`.
3. After the last trial: total score computed and cached, then a loader for **1000 ms** (`showLoaderOnEndDuration = 1000`, `base-task.ts:23,65-71`), then `onComplete` emits `{navigation: NEXT, taskData}` (`base-task.ts:73-80`).

### 3.2 Per-trial sequence (`stroop.component.ts:152-310`)

| Phase             | Behaviour                                                                                              | Duration                                                                     | Lines                             |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | --------------------------------- |
| Fixation          | "+" shown, stimulus hidden                                                                             | `durationFixationPresented` = 1000 ms (via `wait()`, a `setTimeout` promise) | 154-159; `commonMethods.ts:77-83` |
| Stimulus          | Trial record pushed; response timeout armed; RT clock started; stimulus and `responseAllowed` set true | until valid key or `maxResponseTime` = 2000 ms                               | 161-186                           |
| Response/timeout  | Valid key cancels the timeout; timeout hides the stimulus and ends the trial as no-response            |                                                                              | 177-181, 218-253                  |
| Feedback          | Shown if `showFeedbackAfterEachTrial` OR the trial timed out                                           | `durationOfFeedback` = 500 ms                                                | 281-286                           |
| Inter-trial delay | `wait(interTrialDelay)` then next trial                                                                | 0 ms in both blocks                                                          | 304-308                           |

So the nominal trial cycle: 1000 fixation + RT (max 2000) + 500 feedback (practice always; main only on timeout) + 0.

- The stimulus is hidden at `completeRound` immediately on response (`stroop.component.ts:256-258`); there is no fixed stimulus duration after a response.
- Feedback is skipped only when it is not practice and the trial was answered (correct or incorrect); a timed-out trial always shows feedback even in the main block (`:281`).

### 3.3 Timing mechanism (matters for the "better timing" goal)

- RT timer: `TimerService` stores `Date.now()` at `startTimer()` and returns `Date.now() - start` at `stopTimerAndGetTime()` (`AX/app/services/timer.service.ts:11-28`). Millisecond integers, not `performance.now()`.
- The clock is started in `beginRound` immediately before `showStimulus = true` (`stroop.component.ts:183-185`). Angular renders on the next change-detection tick, so recorded RT includes an unmeasured render delay. No frame-sync (no `requestAnimationFrame`), no onset timestamp from the display.
- Timeout is `window.setTimeout(maxResponseTime)` (`:193-197`), armed just before the stimulus appears (`:177-181`), so it is subject to timer clamping and jitter.
- Input: `@HostListener('window:keypress')` (`:218`). `keypress` is deprecated and fires on character keys only; it gives `event.key`, but no hardware timestamp is used (`event.timeStamp` is ignored).
- Fixation and feedback durations use `setTimeout` promises (`commonMethods.ts:77-83`); no jitter measurement or logging of actual durations.

### 3.4 Timing values stored? No

Neither the configured durations nor the actually-realised onset times are stored in trial data (see section 6). The only time fields are `responseTime` and `submitted`.

## 4. Responses and feedback

- Response keys: `1` = red, `2` = blue, `3` = green (`stroop.component.ts:204-207,229-241`; key enum `AX/app/models/InternalDTOs.ts:22-27`). Matching is on `event.key` string equality, so both the top-row and numpad digits produce `'1'/'2'/'3'`. Other keys are ignored (they do not end the trial).
- Stored answer codes are the `UserResponse` enum: `RED`, `GREEN`, `BLUE`, `NA` (`InternalDTOs.ts:64-72`).
- Only the first valid key counts: `responseAllowed` is set false on acceptance (`:224-225`).
- Scoring: correct = 10 points, incorrect = 0, timeout = 0 (`:262-279`). Feedback strings via i18n keys `tasks.feedback.correct` / `incorrect` / `too-slow` (`InternalDTOs.ts:55-61`), text: en "Correct" / "Incorrect" / "Too Slow" (`AX/assets/translate/en.json:39-45`), fr "Correct" / "Incorrect" / "Trop lent" (`fr.json:40-42`), nl "Juist" / "Onjuist" / "Te langzaam" (`nl.json:40-42`).
- `showScoreAfterEachTrial` renders "+10" under the feedback when true and the trial scored (`html:15-19`); false in both blocks, so never shown.
- Total score: sum of `score` over the **current block's** `taskData` only (`:296-298`), stored in the shared cache under `stroop-total-score` (`:36-38,300`). The main block's value overwrites the practice block's (comment `:299`). Max possible = 600 (60 x 10). The final display replaces `???` in the text with the cached value (`AX/app/pages/tasks/task-playables/task-display/task-display.component.ts:105-118`; SQL `4-stroop.sql:280-287`).
- A skip button is always rendered during the task (`html:20`, `AX/app/pages/tasks/shared/skip-button/skip-button.component.ts:12-34`) behind a confirmation dialog; skipping emits `onComplete` with `wasSkipped: true` and the partial `taskData` (`base-task.ts:82-88`).

## 5. Counterbalancing and instruction/display content

### 5.1 Counterbalancing

- Config: `taskConfig.counterBalanceGroups = {"1":1,"2":2,"3":3,"4":4}` (`4-stroop.sql:9-16`).
- Player draws `counterbalanceNumber = getRandomNumber(1, keys+1)`, so a uniform random integer 1-4 per task run, client-side (`task-player.component.ts:129-136`).
- The Stroop component reads `this.counterbalance = counterBalanceGroups[counterbalanceNumber]` (`stroop.component.ts:135`) and never references it again (the only uses of `counterbalance` in the file are the field declaration `:66` and that assignment). Stimuli, keys, and display are unaffected, and the group is not written to the uploaded data.
- Possible intent (not evidenced in code): the 4 groups might have been meant for key or colour mappings. Do not infer; flag as an open question for the owner.

### 5.2 `submitted` mutation quirk

`handleRoundInteraction` runs on every `keypress`. When the last trial record exists, its first line reassigns `currentTrial.submitted` to the current ISO time (`stroop.component.ts:220-221`) before any validity check. So a stray keypress during fixation, feedback, or after the response overwrites the previous trial's `submitted`. Combined with the initial value set at stimulus onset (`:172`) and the overwrite on valid response/timeout, `submitted` is effectively "time of the last keypress or timeout affecting that trial", not a reliable onset or response timestamp.

### 5.3 Instruction displays (canonical text, English / French)

All in `4-stroop.sql`; display component rendering in `task-display.component.ts`. Language comes from the ngx-translate current language; instruction text exists only for `en` and `fr` (no `nl`).

1. **Welcome to the Stroop Task / Bienvenue au jeu des couleurs** (`:18-75`)
   - "Read the instructions carefully."
   - "In this task, different words for colors (Ex. "BLUE") will be presented in different colored ink:"
   - image `stroop_ink_examples_{en|fr}.png`
   - "You have to respond to the **COLOR** of the ink that the word is printed in, **NOT** the word itself."
   - image `stroop_ink_instructions_{en|fr}.png`
   - "Click "NEXT" to proceed"
2. **Here are some examples:** (`:76-140`): "BLUE" in red ink -> 1; blue ink -> 2; green ink -> 3; "Again, only the COLOR of the ink matters, NOT the word itself."; "Please use the number keys "1", "2", "3" on your keyboard to respond."; instructions image; "Click "NEXT" to proceed".
3. **Practice Round** (`:141-184`): "Let's practice"; "Good luck! You will have very little time to respond, so be ready."; instructions image; "The game will launch in full-screen. Click "START" when you are ready for the practice round."
4. **Practice round is now complete!** (`:203-253`): "You will now play the actual game."; "You will earn 10 points for every right answer."; "Good luck!"; image; "Click "START" when you are ready for the actual game".
5. **Congratulations! You finished the game successfully.** (`:272-310`): "You scored: ??? points" (cached injection, `cacheKey: "stroop-total-score"`, `:280-287`); "Thank you for your participation."; "Click "NEXT" to continue".

- Images (all four exist): `AX/assets/images/instructions/strooptask/stroop_ink_examples_en.png`, `..._fr.png`, `stroop_ink_instructions_en.png`, `..._fr.png`. Image bytes were not inspected; the on-image colour-key content is therefore not documented here.
- Button text: `isStart: true` slides show START, others NEXT (`AX/app/pages/tasks/shared/navigation-buttons/navigation-buttons.component.ts:37-46`; `task-display.component.ts:185-193`).
- Display slides emit no task data (`task-display.component.ts:99`), so they are never uploaded.
- Fullscreen: the slide text says "launch in full-screen", but the Stroop component never requests it. `setFullScreen()` is a global defined in `AX/index.html:23-37` and called when a participant starts a study (`AX/app/pages/participant/participant-dashboard/participant-studies/participant-study/participant-study.component.ts:133-136`) and in crowdsource login (`AX/app/pages/landing-page/crowdsource-login/crowdsource-login.component.ts:172`). Fullscreen is therefore engaged at study launch, not on START.

## 6. Data: per-trial columns and per-run record

### 6.1 Per-trial record (client-defined, schemaless on the server)

Type `StroopTaskData extends BaseParticipantData` (`AX/app/models/ParticipantData.ts:27-42`); object constructed at `stroop.component.ts:163-175`:

| Field          | Type / value                                                                                                                                        | Set at             |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `userID`       | string: email for crowdsourced users, numeric id as string otherwise (task-player state, `task-player.component.ts:120-125`); `"TEST"` in test mode | `:164`             |
| `trial`        | 1-based counter, **resets per block** (instance field, `:78,165`)                                                                                   | `:165`             |
| `actualAnswer` | ink colour uppercased: `RED`/`BLUE`/`GREEN`                                                                                                         | `:166`             |
| `userAnswer`   | `RED`/`BLUE`/`GREEN`, or `NA` on timeout                                                                                                            | `:167,231-238,246` |
| `isCongruent`  | `color === text` computed at render                                                                                                                 | `:168`             |
| `responseTime` | ms from `Date.now()` diff; **2000 (constant) on timeout**                                                                                           | `:169,227,248`     |
| `isCorrect`    | bool                                                                                                                                                | `:170,264-277`     |
| `score`        | 10 / 0                                                                                                                                              | `:171,266,276`     |
| `submitted`    | ISO-8601 UTC string; see 5.2 for its unreliable semantics                                                                                           | `:172,221`         |
| `isPractice`   | bool, from block config                                                                                                                             | `:173`             |
| `studyId`      | number                                                                                                                                              | `:174`             |

Not stored per trial: the displayed word (derivable only for congruent trials; for incongruent trials the word is lost), stimulus onset time, realised fixation/feedback durations, counterbalance group, input device/key code, language, block index/order, trial type label other than the `isCongruent` boolean. Timeout trials are `userAnswer = NA`, `isCorrect = false`, `score = 0`, `responseTime = 2000`.

### 6.2 Upload and per-run storage

- After each block component completes, `TaskPlayerComponent.handleOnComplete` uploads that block's `taskData` (mode `actual` only; skipped in `test` mode) (`task-player.component.ts:193-231`). A failed upload calls `taskManager.handleErr` and stops the flow, with no retry (`:206-210,223-225`).
- Request: `POST {apiBaseURL}/participantdata` with `{userId, studyId, taskOrder, participantType, submittedAt, metadata, data}` (`AX/app/services/study-data.service.ts:18-39`; type `ParticipantData.ts:253-261`). `participantType` is `CROWDSOURCED` or `ACCOUNTHOLDER` (`study-data.service.ts:30`). `metadata` is `{}` or `{wasSkipped: true}` (`task-player.component.ts:261`).
- Server: route `POST /participantdata` (`NE/src/setup/Router.go:77-80`), controller binds JSON to the model (`NE/src/controllers/ParticipantData.controller.go:13-23`), service passes straight through (`NE/src/services/ParticipantData.service.go:15-18`), no validation of trial contents.
- Table (`NE/src/models/ParticipantData.model.go:17-29`): `participant_data(user_id VARCHAR(255), study_id INT UNSIGNED, task_order INT, participant_type ENUM('CROWDSOURCED','ACCOUNTHOLDER'), submitted_at DATETIME NOT NULL, metadata JSON NOT NULL DEFAULT {}, data JSON)`, **primary key `(study_id, task_order, user_id)`**, FK to `study_tasks(study_id, task_order)`. Go model fields: `NE/src/models/ParticipantData.model.go:33-41`; `data` is `[]map[string]interface{}` (`:14,40`).
- **One row per (study, task slot, user)**, regardless of the number of blocks. First upload inserts; later uploads for the same key append the trial objects to the existing `data` array and overwrite `metadata` (`NE/src/database/ParticipantData.database.go:32-81`). Practice (15 objects) then main (60 objects) therefore produce a single 75-element `data` array, ordered practice-first, separable only via `isPractice` (and `trial` restarting at 1).
- `submitted_at` is set to server `time.Now().UTC()` on first insert; the client-supplied `submittedAt` is ignored (`database.go:46`), and the column is not updated on append (`:66-76`).
- `task_order` is the position of the task within the study (`task-player.component.ts:257-258`), so the Stroop task-level ID in the row is `(study_id, task_order)`, with `task_id = 4` reachable only through `study_tasks`.
- There is no run or session identifier, no config snapshot, no code or version stamp, and no counterbalance/seed stored with the run. Re-running the same task slot for the same user appends to the existing array (no uniqueness break because append is used), merging runs indistinguishably.
- Reads: `GET /participantdata/:studyId/:taskOrder` (same-organisation authorisation, `NE/src/services/ParticipantData.service.go:22-53`) and `GET /participantdata/:studyId?wasSkipped=` (`Router.go:81-82`, controller `:44-69`).
- Completion: for non-crowdsourced users the task is marked complete when the last non-generic step has uploaded or on skip (`task-player.component.ts:196-205,235-249`).

## 7. Testing in the legacy repo

- Only the stimulus generator has tests: throws on `numCongruent > numTrials`; 60 trials / 40 congruent produces the right counts; congruent means word equals colour, incongruent means different (`AX/app/services/data-generation/data-generation.service.spec.ts:54-80`). No tests for the Stroop component, timing, or key handling.

## 8. Open questions for the owner (not answerable from the repo)

1. Is the 60/40 (practice 15/8) canonical SQL what production actually runs, and do any studies use a `study_tasks.config` override for Stroop? (Needs a DB query.)
2. What was the 4-group counterbalance meant to do? It currently does nothing.
3. Is the 2:1 congruent:incongruent ratio in the main block an intentional design choice? The practice block is ~53% congruent (8/15).
4. Are the on-screen colours the literal CSS `red`/`blue`/`green` (pure `#FF0000`, `#0000FF`, `#008000`)? Note CSS `green` is `#008000`, not `#00FF00`. Only the keyword is in code (`stroop.component.html:4`); the rendered hex is a browser default.
5. The instruction images' content was not inspected.
6. Do Dutch participants ever run Stroop? There is no `nl` instruction text and no `nl` word mapping, but `nl` feedback strings exist.
