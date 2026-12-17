# Research: jsPsych capabilities and timing fidelity

Ticket: [03-research-jspsych](../tickets/03-research-jspsych.md)
Checked: 2026-11-19. **Version checked: `jspsych@8.4.0`** (latest stable per the [GitHub releases](https://github.com/jspsych/jsPsych/releases); `packages/jspsych/package.json` on `main` also reads 8.4.0). Docs read at jspsych.org `/latest/` and as raw Markdown on `main`.

Confidence tags: **[verified]** = read directly from the primary source this session. **[unverified]** = came only from a search snippet or secondary summary; confirm before relying on it.

Method note: pages were fetched through a summarising fetch tool, so statements are paraphrases of the sources, not quotes. Peer-reviewed papers were mostly paywalled or bot-blocked; see "Timing studies".

## 1. Version, packaging, plugin and extension model

- Core `jspsych` 8.4.0 (released 2026-11-14 per release notes): adds `jsPsych.adaptive` (`createStaircase()`, `createInterleaved()`). Behaviour change: functions in a trial's `data` parameter, and dynamic parameters such as `post_trial_gap`, are now evaluated at trial start rather than after the trial; response-dependent values belong in `on_finish`. [verified: [releases](https://github.com/jspsych/jsPsych/releases)]
- 8.3.0 added `wait_for_key_release` and an `rt_key_duration` data field to the html/image/video keyboard-response plugins (plugin versions 2.2.0). [verified: releases]
- Package: MIT licence, ESM `import` and CJS `require` entry points, TypeScript typings (`dist/index.d.ts`); you import `initJsPsych` from `jspsych` and plugin packages separately (`@jspsych/plugin-*`). [verified: [package.json](https://github.com/jspsych/jsPsych/blob/main/packages/jspsych/package.json), [plugins overview](https://www.jspsych.org/latest/overview/plugins/)]
- Plugins and core are versioned independently (docs examples: core 8.3.0 with image-keyboard-response 2.2.0). [verified: plugins overview]
- **Plugin model**: since v7, a plugin is a class with `constructor(jsPsych)`, a static `info` (`name`, `version`, `parameters`, `data`) and `trial(display_element, trial, on_load)`. In v8+ `trial` may be `async` and return the data object, which is equivalent to calling `jsPsych.finishTrial(data)`. Parameter types are declared via `ParameterType` (BOOL, STRING, INT, FLOAT, FUNCTION, KEY, KEYS, SELECT, HTML_STRING, IMAGE, AUDIO, VIDEO, OBJECT, COMPLEX, TIMELINE). `npx @jspsych/new-plugin` scaffolds JS or TS. Use `jsPsych.pluginAPI.setTimeout()` so timeouts are cleaned up when a trial ends. [verified: [plugin development](https://www.jspsych.org/latest/developers/plugin-development/)]
- **Common trial parameters** on every plugin: `data`, `post_trial_gap`, `on_start`, `on_load`, `on_finish`, `css_classes`, `save_trial_parameters`, `save_timeline_variables`, `record_data`. [verified: plugins overview]
- **Extensions**: class with `initialize(params)` (returns a Promise, runs once at init), `on_start`, `on_load`, `on_finish` (returns data merged into the trial data, before the trial's own `on_finish`). Enabled globally in `initJsPsych({extensions})` and per trial in the trial's `extensions` list. Official extensions: mouse-tracking, pipe (DataPipe), record-video, webgazer; community ones live in jspsych-contrib. [verified: [extension development](https://github.com/jspsych/jsPsych/blob/main/docs/developers/extension-development.md), [extensions](https://www.jspsych.org/latest/overview/extensions/), [list](https://github.com/jspsych/jsPsych/blob/main/docs/extensions/list-of-extensions.md)]
- Browser support: officially recent Chrome, Firefox, Safari, Edge on desktop; mobile works generally but `*-keyboard-response` plugins do not work without a text box; no official mobile browser support list. [verified: [browser-device-support](https://github.com/jspsych/jsPsych/blob/main/docs/overview/browser-device-support.md)]

## 2. Timing

### What the code does (source, `main`)

- **Response time**: keyboard RT uses `performance.now()` (default `rt_method: "performance"`): start = time `getKeyboardResponse` is called, end = time the `keydown` listener runs, rounded to whole ms. It does **not** use `event.timeStamp`. An `"audio"` method measures from the AudioContext clock. Listeners are attached to the display root. `minimum_valid_rt` (init setting, default 0) ignores faster keyboard responses (not buttons/sliders). [verified: [KeyboardListenerAPI.ts](https://github.com/jspsych/jsPsych/blob/main/packages/jspsych/src/modules/plugin-api/KeyboardListenerAPI.ts), [reference](https://www.jspsych.org/latest/reference/jspsych/)]
- **Display duration**: `pluginAPI.setTimeout` is a thin wrapper on `window.setTimeout` that records handles; there is no `requestAnimationFrame` in it. In `plugin-image-keyboard-response`, `stimulus_duration` hides the stimulus via `setTimeout` (CSS `visibility: hidden`), and `trial_duration` ends the trial via `setTimeout`. [verified: [TimeoutAPI.ts](https://github.com/jspsych/jsPsych/blob/main/packages/jspsych/src/modules/plugin-api/TimeoutAPI.ts), [image-keyboard-response source](https://github.com/jspsych/jsPsych/blob/main/packages/plugin-image-keyboard-response/src/index.ts)]
- **RT clock start is not tied to paint**: the image plugin starts the keyboard listener right after DOM insertion, so RT is measured from "listener registered", not from the frame in which the stimulus actually painted. For an uncached image on canvas, drawing happens in `img.onload`, widening the gap. Preloading mitigates the load gap but not the compositor/paint latency. [verified: same source; the reading of the gap is this note's inference from the code]
- **Trial/elapsed time**: `time_elapsed` is computed with `Date` (`new Date()` at run start), not `performance.now()`. [verified: [JsPsych.ts](https://github.com/jspsych/jsPsych/blob/main/packages/jspsych/src/JsPsych.ts)]
- **No built-in rAF-based frame scheduling**. The docs state frame-level control "usually requires experiment-specific code" and may need browser restrictions, and recommend the community `jspsych-psychophysics` plugin (Kuroki) for accurate display duration and SOA. [verified: [timing-accuracy](https://github.com/jspsych/jsPsych/blob/main/docs/overview/timing-accuracy.md)]
- Writing a custom plugin (our route to rAF-synced onset and logged frame timestamps) is supported via the plugin API above; nothing in the core prevents a plugin from using `requestAnimationFrame` and `performance.now()` itself. [verified that the API allows it; no jsPsych doc describes a rAF pattern]

### What the jsPsych docs claim

[verified: timing-accuracy page]

- Display timing is less precise than desktop lab software; one or two frames (about 17 to 33 ms) matter for some experiments.
- JS RTs comparable to Psychophysics Toolbox/E-Prime but "about 10-40 ms longer", similar variability.
- The page warns its cited findings may be out of date for current browsers and says to check performance on current versions. It cites Bridges 2020, Anwyl-Irvine 2020, Pronk 2020, Pinet 2017, de Leeuw and Motz 2016, Hilbig 2016, Reimers and Stewart 2015.

### Timing studies (peer reviewed)

Full text of most of these was blocked (paywall/bot-check), so numbers below are from abstracts/search snippets unless marked.

- de Leeuw and Motz (2016), _Behav Res Methods_ 48(1):1-12, [DOI 10.3758/s13428-015-0567-2](https://doi.org/10.3758/s13428-015-0567-2): jsPsych (JavaScript) RTs about 25 ms longer than Psychophysics Toolbox, similar variability, equal sensitivity to the experimental effect. [unverified: abstract via search snippet; full text not read]
- Pinet et al. (2017), "Measuring sequences of keystrokes with jsPsych: Reliability of response times and interkeystroke intervals", _Behav Res Methods_ 49(3):1163-1176, [DOI 10.3758/s13428-016-0776-3](https://doi.org/10.3758/s13428-016-0776-3), PMID 27412730. Title and bibliographic details verified via [PubMed](https://pubmed.ncbi.nlm.nih.gov/27412730/). The claim of a constant offset (~60 ms for keystroke RT, none for inter-keystroke intervals) came from a search summary only. [unverified]
- Bridges et al. (2020), "The timing mega-study: comparing a range of experiment generators, both lab-based and online", _PeerJ_ 8:e9414, [DOI 10.7717/peerj.9414](https://peerj.com/articles/9414). Tested jsPsych among others with a hardware measurement box over 110,000+ trials. Authors conclude online packages are less precise than lab ones, vary considerably by OS/browser combination, and urge researchers to validate timing on their own stimuli and hardware. [unverified as to numbers: abstract-level only; the full text and per-browser jsPsych table were not retrieved. Companion table: [docs.psychopy.org/timing/2020/table3.html](https://docs.psychopy.org/timing/2020/table3.html)]
- Anwyl-Irvine et al. (2021), "Realistic precision and accuracy of online experiment platforms, web browsers, and devices", _Behav Res Methods_, DOI 10.3758/s13428-020-01501-5. Could not be read (paywall). [not read]
- **Implication for tickets 07/08 (inference, not a source claim)**: the primary sources support "RT error of tens of ms and SD of a few ms, strongly browser/OS dependent" for stock jsPsych. They do not support promising frame-accurate onset without custom rAF work. A first-party timing validation on target stimuli/hardware is explicitly recommended by Bridges et al.

## 3. Data model and trial data

All [verified: [data overview](https://www.jspsych.org/latest/overview/data/), [data reference](https://www.jspsych.org/latest/reference/jspsych-data/), plugins overview].

- Every trial records `trial_type`, `trial_index` (cannot be removed) and `time_elapsed`, plus the plugin's own fields (e.g. `rt`, `response`, `stimulus`). The data docs do not list default fields explicitly; the first three are documented on the plugins page.
- Data is a flat, append-only in-memory `DataCollection` (one row per trial) held in the browser. API: `jsPsych.data.get()`, `getLastTrialData()`, `getLastTimelineData()`, `addProperties()` (applies to past and future trials), `write()` (used internally by `finishTrial`; the docs say not to call it yourself), `getInteractionData()`, `getURLVariable()`, `urlVariables()`. `DataCollection` has `filter`, `filterCustom`, `select`, `csv`, `json`, `localSave`, `ignore`, `join`, etc.
- Custom data: per-trial `data` param (inherited by nested timelines), `on_finish` mutates the trial's data, `record_data: false` suppresses a trial, `save_trial_parameters` and `save_timeline_variables` add parameter values to rows.
- Interaction data (separate stream from trial rows): `blur`, `focus`, `fullscreenenter`, `fullscreenexit`, each with `type`, `trial` index, `time` (ms since start); hook `on_interaction_data_update`. [verified: [record-browser-interactions](https://github.com/jspsych/jsPsych/blob/main/docs/overview/record-browser-interactions.md)]
- Hooks on `initJsPsych`: `on_trial_start`, `on_trial_finish`, `on_data_update` (fires on every `data.write`, so also each `finishTrial`), `on_finish`, `on_close` (wired to `window` `beforeunload`), `on_interaction_data_update`. [verified: [reference](https://www.jspsych.org/latest/reference/jspsych/), JsPsych.ts]
- jsPsych has **no built-in permanent storage**. Docs show PHP/MySQL examples, recommend wrapping uploads in an `async` `call-function` trial so they complete before exit, and warn `localSave` is not for online collection. The official `pipe` extension stages each trial's data and submits at end (including after `abortExperiment()`). [verified: data overview, [releases](https://github.com/jspsych/jsPsych/releases)]
- Row shape is per-plugin and schema-less at the core level; each plugin's `info.data` documents its columns. Consequence (inference): a typed shared schema for trial rows must be owned by wecog2.0, not taken from jsPsych.

## 4. Use inside React

- **No official React guidance found.** Searches of jspsych.org and the repo returned no React integration docs or `@jspsych/react` package. Only historical, closed, unmerged PRs ([#482](https://github.com/jspsych/jsPsych/pull/482), [#525](https://github.com/jspsych/jsPsych/pull/525), [#653](https://github.com/jspsych/jsPsych/pull/653)) from the pre-v7 era about making jsPsych importable, and [issue #2448](https://github.com/jspsych/jsPsych/issues/2448) (Next.js: jsPsych needs `window`, conflicts with SSR; closed, no fix shown). [verified: GitHub API search; absence-of-evidence caveat applies]
- **What the source implies (inferences from [JsPsych.ts](https://github.com/jspsych/jsPsych/blob/main/packages/jspsych/src/JsPsych.ts))**:
  - jsPsych imperatively owns a DOM subtree: `display_element` accepts an element or an id (looked up with `querySelector("#"+id)`); it appends its own `.jspsych-content-wrapper` > `#jspsych-content` into it, and plugins write `innerHTML` into it. A React component would need to render a stable, empty container and never let React reconcile its children.
  - `run(timeline)` is a single-shot async call; the instance is created by `initJsPsych()` (it is a factory, not a singleton, but each run sets an attribute on `document.documentElement` and adds a `beforeunload` listener to `window` that is never removed, and uses the fixed id `jspsych-content`). Strict-mode double mounts or re-mounts would therefore need explicit teardown (`abortExperiment()`), and two concurrent instances need separate display elements.
  - Callbacks that need the instance must close over it after creation, e.g. `const jsPsych = initJsPsych({ on_trial_finish: d => f(d, jsPsych) })` (maintainer pattern, [discussion #2179](https://github.com/jspsych/jsPsych/discussions/2179)).
  - Requires `window`/`document`, so client-only rendering; SSR must not import-and-run it.
- Options to evaluate later (not sources): (a) wrap jsPsych in a ref-owned container component; (b) use jsPsych only as a plugin/timeline engine and keep React shell outside the stimulus area; (c) write plugins that mount React into `display_element` themselves (the plugin `trial(display_element, trial, on_load)` signature allows this; no doc covers it).

## 5. Custom stimuli and preloading

All [verified: [media-preloading](https://www.jspsych.org/latest/overview/media-preloading/), plugin source].

- `preload` plugin: `auto_preload: true` scans the timeline for direct plugin parameters; use `images`, `audio`, `video` for stimuli hidden in HTML strings, function returns or timeline variables; `trials` allows per-block batches. Duplicates are removed. Preloading exists so load delays do not distort stimulus duration and RT. Video preload does not work from `file://` and needs a server.
- Error handling: a load error stops the experiment by default. `continue_after_error: true` records `success`, `timeout`, and failed-file lists in trial data. `max_load_time` (default none), `show_detailed_errors`, `on_success`, `on_error` per file (may be cancelled on trial end).
- `use_webaudio` (default true) controls WebAudio vs HTML5 audio. `file://` "safe mode" disables WebAudio and video preload (`override_safe_mode`). [verified: reference]
- Images via the image plugin render on a `<canvas>` by default (`render_on_canvas: true`) or as `<img>`; stimulus hide is via CSS visibility. Arbitrary HTML stimuli via html-* plugins; arbitrary rendering via a custom plugin or canvas plugins taking function parameters.
- Dynamic parameters: functions are evaluated at trial start (all versions per docs; 8.4.0 release notes narrow the `data` function case, see section 1). Plugins whose parameter type is `FUNCTION` are exempt. [verified: [dynamic-parameters](https://github.com/jspsych/jsPsych/blob/main/docs/overview/dynamic-parameters.md)]

## 6. Resumability and partial data saving

- **No built-in resume.** Source has `pauseExperiment()`/`resumeExperiment()`, but these only pause between trials in a live page (`timeline.pause()/resume()`); no state is persisted, and nothing restores a timeline after reload. The running-experiments docs do not discuss resume or reload. Multi-session and counterbalancing need server-side per-participant storage. [verified: JsPsych.ts, [running-experiments](https://github.com/jspsych/jsPsych/blob/main/docs/overview/running-experiments.md), [reference](https://www.jspsych.org/latest/reference/jspsych/)]
- **Available primitives for partial saving**: `on_trial_finish` / `on_data_update` (per trial), `on_close` (`beforeunload`), `getProgress()` (`total_trials`, `current_trial_global`, `percent_complete`, approximate for complex timelines), `abortExperiment(message, data)`, and the `pipe` extension's per-trial staging. [verified]
- Implication (inference): resumable runs require wecog2.0 to own durable trial logging (write each trial row as it completes) and its own cursor of "next unit"; jsPsych timelines with loops, conditional functions and randomisation are not serialisable by jsPsych itself, so resuming at a trial/block boundary by rebuilding a fresh timeline from the cursor is the realistic pattern.
- Other primitives: `jsPsych.getStartTime()`, `getTotalTime()`, `getInitSettings()`, `getCurrentTrial()`, `version()`. [verified: reference]

## Open gaps (not resolved from primary sources)

1. Numeric jsPsych timing results from Bridges 2020 and Anwyl-Irvine 2021 were not retrieved; read the full PDFs before quoting numbers in an ADR.
2. Pinet 2017 and de Leeuw and Motz 2016 numbers are from secondary snippets.
3. No official React guidance; any React integration is an engineering design, not documented behaviour.
4. Did not test actual behaviour (no code run); all findings are from docs and source reads. rAF-based custom plugin precision is unmeasured here.
