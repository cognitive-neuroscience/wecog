---
title: "Web timing benchmarks and how other libraries schedule stimuli"
label: wayfinder:research
ticket: ../tickets/16-research-timing-libraries.md
---

# Web timing: benchmark numbers and scheduling mechanisms

Planning note for the jsPsych rewrite. Does not repeat [jsPsych section 2](./jspsych.md) (jsPsych's own code and docs). Tags: **[verified]** = read in the primary source this session; **[derived]** = my arithmetic on verified numbers; **[vendor]** = from a library vendor's own docs (first-party but not peer reviewed); **[unverified]**.

## 0. Headline and caveats

- The Bridges table has **no visual onset column for any browser package**. The authors say a browser cannot send a hardware trigger, so absolute onset lag could not be measured online; only visual _duration_, audiovisual sync and response time were. "Visual onset" numbers exist only for the lab (desktop) packages (Table 2, not reproduced here). [verified: Bridges et al. 2020, Discussion, "For the online packages, we could not measure the absolute lag..."]
- The measure closest to "onset" for online packages is **RT lag**, which the authors say conflates onset delay and key-detection delay ("it isn't clear whether this is caused by a delay in the visual stimulus appearing, or a delay in detecting the keypress"). [verified]
- Bridges describes its own results as "approaching a best-case scenario": simple white square, correctly configured monitor, 1 kHz button box (MilliKey) not a commodity keyboard, one machine per OS. They state results should not replace study-specific validation. [verified]
- Bridges authors are PsychoPy/PsychoJS authors with a declared financial interest in Pavlovia; Anwyl-Irvine et al. are Gorilla authors. Both are peer reviewed but each had a stake in the package it built. [verified: Bridges, Competing Interests; Anwyl-Irvine author affiliations are Gorilla staff, from the paper's own text describing "our platform, Gorilla"]
- Versions differ and matter: Bridges tested jsPsych 6.0, lab.js 2.4.4 (as written in the paper), PsychoJS 2020.1, Gorilla build 20190828; Anwyl-Irvine tested jsPsych 6.0.5, lab.js 19.1.0, PsychoJS 3.1.5, Gorilla 20190828. All pre-date jsPsych 7/8. [verified]

## 1. Bridges et al. 2020, PeerJ 8:e9414

Sources: full text via PMC ([PMC7512138](https://pmc.ncbi.nlm.nih.gov/articles/PMC7512138/); peerj.com itself returned HTTP 403 to automated fetch) and the interactive table at [psychopy.org/timing/2020/table3.html](https://www.psychopy.org/timing/2020/table3.html). I parsed both from raw HTML; the 40 rows match cell for cell (only formatting differs: "42" vs "42.00", "n/a" vs "nan"). [verified] Raw data: OSF https://osf.io/3kx7g/ (not opened).

### Method [verified]

- Hardware: Black Box Toolkit v2 (photodiode on top-centre of an AOC 23.8" 60 Hz LCD, 1920x1080); LabHackers USB2TTL8 trigger box (lab packages only); responses from the BBTK robotic response key actuator pressing a 1 kHz MilliKey button box (actuator fired 100 ms after photodiode-detected onset, 50 ms press, 16 ms solenoid offset applied).
- Task: 300 ms black, then 200 ms white square, 1,000 trials per configuration, one trial sequence repeated back to back. Stimuli preloaded in all packages.
- Browsers (Table 1): Mac Firefox 68.0.2, Chrome 76, Safari 12.1.1; Win10 Firefox 69, Chrome 77, Edge 44 and Edge Chromium 78; Linux Firefox 69.0.2, Chrome 76. Machines: Windows 10, Ubuntu 18.04, macOS 10.14.5 (Mac Mini); fixed hardware.
- Package set-up: jsPsych built from timeline plus the `image-keyboard-response` plugin (black image 300 ms, then white image 200 ms with any-key response ending the trial), preload on, run via Pavlovia. lab.js built in the Builder: Frame with Sequence of two Canvas displays; the stimulus canvas has a 200 ms timeout. PsychoJS code was auto-exported from Builder (uses WebGL). Gorilla: Task Builder with image and keyboard Zones, run with "Preview Task". Testable: CSV-defined trials. No significance tests were run, deliberately.
- Column definitions as the source gives them: "The Var(iability) measures are the inter-trial standard deviations of the various latencies for that configuration. The table is sorted by the mean of those variabilities (Mean Precision). The Lag/Bias measures are the mean latencies for that configuration. In the case of audiovisual synchrony, a negative bias indicates the audio led the visual stimulus, a positive bias means the visual led the audio." Cell colouring in the paper: green for precision <=1 ms or lag <=5 ms, pink for precision >10 ms or lag >20 ms. All values in ms.
- "RT" = response-time latency: recorded RT minus the true actuator RT, so RT Lag is the mean recording error and RT Var is its SD across trials in that one configuration. "Visual duration" = measured vs requested 200 ms. "Mean Precision" = mean of the three Var columns.

### Table 3: web-based packages, all 40 rows [verified]

| Package      | OS     | Browser               | Mean precision | RT Var (SD) | RT Lag (mean) | Vis. duration Var | Vis. duration Bias | A/V Var | A/V bias |
| ------------ | ------ | --------------------- | -------------- | ----------- | ------------- | ----------------- | ------------------ | ------- | -------- |
| jsPsych      | MacOS  | Chrome                | 5.62           | 5.68        | 41.42         | 5.74              | 3.25               | 5.45    | -9.71    |
| jsPsych      | MacOS  | Firefox               | 5.16           | 6.85        | 53.70         | 2.57              | 3.27               | 6.05    | -15.29   |
| jsPsych      | MacOS  | Safari                | 3.39           | 0.66        | 31.31         | 4.39              | 3.09               | 5.11    | -23.48   |
| jsPsych      | Ubuntu | Chrome                | 4.63           | 3.23        | 48.29         | 4.33              | 4.05               | 6.34    | 27.73    |
| jsPsych      | Ubuntu | Firefox               | 5.12           | 4.11        | 31.38         | 4.84              | 4.05               | 6.43    | 10.55    |
| jsPsych      | Win10  | Chrome                | 6.23           | 7.85        | 23.27         | 5.10              | 3.60               | 5.73    | 43.57    |
| jsPsych      | Win10  | Edge (Chromium-based) | 3.85           | 1.74        | 15.19         | 4.21              | 2.97               | 5.60    | 44.51    |
| jsPsych      | Win10  | Firefox               | 7.38           | 8.37        | 25.70         | 7.04              | 15.32              | 6.74    | 32.32    |
| Lab.js       | MacOS  | Chrome                | 5.79           | 3.26        | 20.30         | 8.78              | 6.51               | 5.31    | -0.21    |
| Lab.js       | MacOS  | Firefox               | 4.20           | 0.97        | 16.38         | 8.61              | 19.51              | 3.01    | 4.26     |
| Lab.js       | Ubuntu | Chrome                | 5.12           | 8.27        | 31.79         | 1.19              | 2.34               | 5.91    | 198.05   |
| Lab.js       | Ubuntu | Firefox               | 6.19           | 2.91        | 25.54         | 10.22             | 13.66              | 5.44    | 185.35   |
| Lab.js       | Win10  | Chrome                | 9.48           | 8.44        | 19.20         | 7.76              | -1.73              | 12.25   | 86.03    |
| Lab.js       | Win10  | Edge (Chromium-based) | 8.57           | 4.22        | 17.14         | 8.03              | -4.90              | 13.45   | 82.45    |
| Lab.js       | Win10  | Firefox               | 5.78           | 7.88        | 8.22          | 4.21              | 14.25              | 5.25    | 70.93    |
| PsychoPy     | MacOS  | Chrome                | 4.84           | 3.22        | 35.29         | 6.47              | -0.30              | 4.82    | -6.86    |
| PsychoPy     | MacOS  | Firefox               | 2.65           | 1.17        | 67.01         | 3.38              | 0.24               | 3.40    | -10.21   |
| PsychoPy     | MacOS  | Safari                | 2.66           | 1.05        | 33.50         | 4.26              | 0.49               | nan     | nan      |
| PsychoPy     | Ubuntu | Chrome                | 4.14           | 0.20        | 66.98         | 1.77              | 1.77               | 10.45   | 187.19   |
| PsychoPy     | Ubuntu | Firefox               | 3.97           | 1.57        | 42.50         | 4.97              | 1.02               | 5.36    | 190.45   |
| PsychoPy     | Win10  | Chrome                | 1.36           | 0.39        | 43.95         | 0.67              | -2.08              | 3.01    | 65.32    |
| PsychoPy     | Win10  | Edge (Chromium-based) | 4.24           | 1.04        | 46.01         | 3.03              | -3.36              | 8.66    | 63.30    |
| PsychoPy     | Win10  | Edge (Standard)       | 2.22           | 2.03        | 42.00         | 0.93              | -2.28              | 3.69    | 56.19    |
| PsychoPy     | Win10  | Firefox               | 2.76           | 1.96        | 40.97         | 2.42              | -2.61              | 3.90    | 58.93    |
| Gorilla      | MacOS  | Chrome                | 9.76           | 5.30        | 35.31         | 5.36              | 3.40               | 18.61   | 32.03    |
| Gorilla      | MacOS  | Firefox               | 2.18           | 4.47        | 30.34         | 0.94              | 1.16               | 1.12    | 38.43    |
| Gorilla      | MacOS  | Safari                | 19.16          | 1.53        | 29.65         | 30.11             | 22.25              | 25.83   | 285.81   |
| Gorilla      | Ubuntu | Chrome                | 14.17          | 0.43        | 40.85         | 1.66              | 3.36               | 40.42   | 200.55   |
| Gorilla      | Ubuntu | Firefox               | 2.76           | 4.71        | 24.71         | 2.35              | 2.05               | 1.23    | -30.61   |
| Gorilla      | Win10  | Chrome                | 7.89           | 3.58        | 25.60         | 5.03              | 4.24               | 15.06   | 98.84    |
| Gorilla      | Win10  | Edge (Chromium-based) | 11.34          | 4.89        | 23.40         | 3.01              | 1.56               | 26.13   | 121.57   |
| Gorilla      | Win10  | Edge (Standard)       | 5.96           | 4.95        | 40.23         | 7.15              | 4.95               | 5.79    | 70.93    |
| Gorilla      | Win10  | Firefox               | 1.84           | 1.11        | 24.83         | 2.67              | 1.35               | 1.73    | 88.27    |
| Testable.org | MacOS  | Chrome                | 5.52           | 3.99        | 41.94         | 7.43              | 6.34               | 5.13    | 67.20    |
| Testable.org | MacOS  | Firefox               | 6.10           | 5.20        | 57.66         | 7.63              | 22.83              | 5.48    | 40.73    |
| Testable.org | Ubuntu | Chrome                | 5.46           | 4.23        | 47.09         | 7.06              | -11.92             | 5.09    | 94.18    |
| Testable.org | Ubuntu | Firefox               | 4.05           | 3.97        | 31.57         | 3.25              | 1.84               | 4.92    | -44.36   |
| Testable.org | Win10  | Chrome                | 8.08           | 7.88        | 23.96         | 8.38              | -5.90              | 7.98    | 72.57    |
| Testable.org | Win10  | Edge (Chromium-based) | 6.80           | 4.11        | 15.99         | 8.34              | -5.39              | 7.94    | 73.79    |
| Testable.org | Win10  | Firefox               | 3.92           | 3.87        | 31.36         | 2.94              | 1.91               | 4.95    | 76.32    |

Not tested / missing: PsychoPy Safari audiovisual (nan: audio not measurable); Testable Safari audiovisual not run (per the paper); no Edge-legacy for jsPsych, lab.js or Testable; no Safari on lab.js; Linux/Ubuntu only Chrome and Firefox. lab.js has no Ubuntu-Safari or Edge-legacy rows. Row labels "Lab.js" and "Testable.org" as the source prints them.

### Per-package summaries [derived from the 40 rows, unweighted means of the configuration rows]

| Package                  | n rows | RT SD: mean (range) | RT lag: mean (range) | Visual-duration SD: mean (max) | Visual-duration bias: mean (range) |
| ------------------------ | ------ | ------------------- | -------------------- | ------------------------------ | ---------------------------------- |
| jsPsych 6.0              | 8      | 4.81 (0.66 to 8.37) | 33.8 (15.2 to 53.7)  | 4.78 (7.04)                    | +4.95 (+2.97 to +15.32)            |
| lab.js                   | 7      | 5.14 (0.97 to 8.44) | 19.8 (8.2 to 31.8)   | 6.97 (10.22)                   | +7.09 (-4.90 to +19.51)            |
| PsychoPy/PsychoJS 2020.1 | 9      | 1.40 (0.20 to 3.22) | 46.5 (33.5 to 67.0)  | 3.10 (6.47)                    | -0.79 (-3.36 to +1.77)             |
| Gorilla                  | 9      | 3.44 (0.43 to 5.30) | 30.5 (23.4 to 40.9)  | 6.48 (30.11)                   | +4.92 (+1.16 to +22.25)            |
| Testable                 | 7      | 4.75 (3.87 to 7.88) | 35.7 (16.0 to 57.7)  | 6.43 (8.38)                    | +1.39 (-11.92 to +22.83)           |

### Authors' own statements worth quoting in planning [verified]

- Web packages: "lags were certainly more substantial than in desktop configurations. While these were constant within any one browser/operating system combination they varied a great deal between different combinations." Visual-duration SD under 5 ms for "the vast majority" of configurations; RT SD "under 10 ms in all cases."
- jsPsych and Testable: RT inter-trial SD "in the range 3.2-8.4 ms in all configurations" (the 0.66 ms jsPsych Safari row is outside that range as printed in the table, so the prose is slightly inconsistent with Table 3).
- lab.js: "surprisingly low lag values for measures like reaction time but not an improved precision", and some trials had negative lag (recorded RT shorter than possible).
- PsychoJS: lowest RT SD (under 4 ms everywhere) but the highest RT lag; authors suspect WebGL adds a one-frame lag while making the render time more certain.
- Gorilla: good visual precision; struggled with audio (SD over 10 ms in five browsers, lags over 100 ms in three).
- macOS 10.13+ adds a one-frame display delay for native packages too; they attribute 20 ms of RT lag on Mac to it. Linux often did worse online though it was best natively.
- "no online system can yet provide audio stimuli with precisely timed onsets"; absolute RT comparisons between participants are "unwise" for web data; prefer within-subject comparisons.

## 2. Anwyl-Irvine et al. 2021, Behav Res Methods (PMC8367876)

DOI 10.3758/s13428-020-01501-5, full text at [PMC8367876](https://pmc.ncbi.nlm.nih.gov/articles/PMC8367876/) (retrieved). [verified]

Method: BBTK photodiode for visual duration delay (white square 1 to 29 frames, 150 reps each, 4,350 per set-up, 500 ms ISI, PNG images); BBTK robotic actuator pressing a keyboard space key for RT (fixed 100, 200, 300, 500 ms after photodiode onset). Realistic, unmodified consumer devices: Win10 desktop (i5-2500, ASUS 60 Hz monitor), 2017 iMac, Surface Laptop 2, MacBook Air 2016 (keyboards pressed by an actuator, not rewired). Browsers: Chrome 75/76, Firefox 67 to 69, Safari 11/12, Edge 44. Run June to Sept 2019. PsychoJS 3.1.5 could not run on Edge. Fullscreen requested on all platforms. No inferential statistics. [verified]

**Visual Duration Delay (Table 1)**: delay = recorded minus requested duration, ms.

| Platform       | Mean  | SD    | P25    | P50    | P75   |
| -------------- | ----- | ----- | ------ | ------ | ----- |
| Gorilla        | 13.44 | 15.41 | 2.25   | 17.50  | 22.50 |
| lab.js 19.1.0  | 9.79  | 4.69  | 6.17   | 6.90   | 15.70 |
| PsychoJS 3.1.5 | -6.24 | 12.99 | -13.00 | -10.75 | -1.00 |
| jsPsych 6.0.5  | 26.02 | 17.40 | 15.25  | 26.50  | 37.00 |

By browser (mean / SD): Chrome 11.50 / 15.40; Edge 18.72 / 17.88; Firefox 22.58 / 19.80; Safari 30.02 / 15.07. By OS: Windows 12.43 / 17.11; macOS 25.45 / 17.17. [verified, Table 1]

**RT delay (Table 2)**: delay = recorded minus actuator RT, ms.

| Platform       | Mean  | SD    | P25   | P50   | P75   |
| -------------- | ----- | ----- | ----- | ----- | ----- |
| Gorilla        | 78.53 | 8.25  | 73.00 | 78.00 | 83.15 |
| lab.js 19.1.0  | 71.33 | 28.16 | 48.53 | 61.95 | 90.65 |
| PsychoJS 3.1.5 | 82.28 | 16.36 | 70.00 | 79.00 | 95.00 |
| jsPsych 6.0.5  | 87.40 | 15.27 | 76.00 | 83.14 | 95.14 |

By browser (mean / SD): Chrome 78.81 / 18.51; Edge 80.10 / 19.81; Firefox 82.30 / 18.62; Safari 76.50 / 21.86. By device: macOS desktop 85.35 / 18.31; macOS laptop 83.13 / 21.38; Windows desktop 76.24 / 14.47; Windows laptop 73.65 / 20.32. [verified, Table 2]

Text claims [verified]: jsPsych 6.0.5 about 70 ms RT delay on Chrome/Safari desktops, about 110 ms on Firefox macOS desktop, 80 ms Windows Firefox, 85 to 120 ms Edge; jsPsych showed delay for durations 3 to 20 frames on macOS, and (with Firefox and Edge) "should probably be avoided" where varied durations are needed; PsychoJS 3.1.5 RT clustered at 16 ms increments "likely due to RT logging within the animation loop at the time of testing" (authors say late-2019 updates changed this, consistent with Bridges' 2020.1 numbers). Outliers in duration: 22 of 103,500 trials (10 Gorilla, 9 PsychoJS, 4 lab.js, 0 jsPsych). Authors' summary: "no single platform stands out as the best in all features and conditions."

**Why the two papers disagree on magnitude** (authors' own explanation in Bridges, plus the Methods differences above) [verified]: Anwyl-Irvine's SDs are pooled across devices and browsers (and use a commodity keyboard with an actuator), whereas Bridges' Var is within one fixed configuration with a button box. Bridges' RT lag of roughly 15 to 55 ms versus Anwyl-Irvine's roughly 70 to 90 ms mean RT delay is therefore not a contradiction; the two used different rigs, keyboards and definitions. Do not mix numbers across the two papers.

## 3. How each library schedules display and captures responses

### jsPsych

See [jspsych.md section 2](./jspsych.md): `setTimeout` for stimulus and trial durations, `performance.now()` RT from listener registration, no rAF in core. Not repeated.

### lab.js (library v19.1.0, closest tag to Bridges/Anwyl-Irvine's builds; tag SHA 3202e253d73e8bd800b4d45551f67c8d57674796) [verified, own source]

Source: https://github.com/FelixHenninger/lab.js, `packages/library/src/`.

- **Duration timer is frame-aware.** `util/timing.js` `FrameTimeout`: default mode `'closest'`. `tick()` estimates the current frame interval from successive rAF timestamps (keeps the minimum observed as `timingParameters.frameInterval`, starting at 16.68 ms), computes `remainingFrames = (targetTime - frameTime)/frameInterval` and fires the callback when `remainingFrames <= 1.5` ('closest'; 'overshoot' is 1, 'undershoot' 2). While more than 200 ms remain it sleeps with `setTimeout` for half the remaining time minus 100 ms, then polls with `requestAnimationFrame`. `core.js` (about line 426) picks `FrameTimeout` when `options.timing.method === 'frames'` (the default, line 249) and `StackTimeout` (plain `setTimeout`) otherwise.
- **Render and onset timestamps.** `core.js` `render()` does its DOM/canvas work inside a `requestAnimationFrame` handler, logs `timestamps.render`, then in a _second_ `requestAnimationFrame` logs `timestamps.show` and fires the `show` event; the timeout starts counting from `show`. The component duration reported for a timeout end is corrected using the actual switch-frame time (lines about 595 to 660, which also contains a comment that Safari rAF timestamps run one frame ahead of event timing).
- **Responses.** DOM listeners; the response timestamp passed to `respond()` is `ensureHighResTime(e.timeStamp)` (the event's own timestamp, `util/timing.js`, line about 7; falls back to `performance.now()` for old-style epoch timestamps). The key filter in `util/domEvents.js` also discards events whose `timeStamp` precedes the component start time. So RT is measured from the `show` frame timestamp to the browser's event timestamp, i.e. a frame-referenced onset, unlike jsPsych's listener-registration reference.
- Caveat: current `main` (v23 alpha, TypeScript rewrite, commit b8206ad7e558) reorganises these into `core/component.ts` with the same ideas (`FrameTimeout`, `timingParameters`, `performance.now()`) but I only inspected v19.1.0 in depth. [partly unverified for v23]

### PsychoJS (PsychoPy online) [verified, own source]

Source: https://github.com/psychopy/psychojs, `src/` at commit bb87b01881d046e640d12e1de7cafbd96c8378cf (main, Nov 2026) and `js/` at 0ca9e118a4fb85fcf08b4339561026967f9616cf (14 Feb 2020, around release 2020.1).

- **Frame loop.** `util/Scheduler.js` `start()` runs one `requestAnimationFrame(update)` loop; each tick runs scheduled tasks until a render is requested, then calls `window.render()` and requests the next frame. Component start/stop are decided in per-frame routine code (Builder emits frame-count/time checks), so display durations are multiples of the rAF cadence. (Builder-generated routine code was not read; the Bridges paper describes timing by frames on all platforms.)
- **Flip emulation.** `core/Window.js` `render()` (about lines 322 to 358): increments `_frameCount`, renders the PIXI scene (WebGL where available), calls `gl.readPixels` 1x1 to force the GPU to finish, optionally `gl.finish()` if `waitBlanking` (default false), then runs `callOnFlip` callbacks (the same mechanism Bridges used for triggers) and logs. This is why Bridges suspects a one-frame lag with better precision.
- **Clock and RT.** `util/Clock.js`: `MonotonicClock` is `performance.now()/1000` relative to a module-load reference. `core/Keyboard.js` `_addKeyListeners()` attaches `window` `keydown`/`keyup` listeners that stamp `MonotonicClock.getReferenceTime()` (i.e. `performance.now()` at handler execution time, not `event.timeStamp`) into a circular buffer; `getKeys()` computes `rt = tDown - clock.getLastResetTime()`. Key events are therefore time-stamped when the handler runs, but reading and clock reset happen at frame granularity in the scheduler. The 2020-02 snapshot has the same listener structure, so I did not find the "RT logging within the animation loop" change Anwyl-Irvine attributes to v3.1.5 in this snapshot; I did not diff 3.1.5. [unverified which version introduced it]

### Gorilla [vendor-sourced; closed source]

Source code is not public. The following is from Gorilla's own docs and its own peer-reviewed paper.

- **Display**: Gorilla uses `requestAnimationFrame()` to count frames and per frame decides whether to show one more frame: "evaluating for each frame whether it would be more accurate to display for another frame (because there is more than 8ms left to display) or to stop on this frame (because there is less than 8ms left to show)." [vendor: https://support.gorilla.sc/support/troubleshooting-and-technical/timing, "Displaying Stimuli"]. The paper adds that Gorilla times each frame's actual duration rather than assuming 16.667 ms, "to our knowledge is not used in other experiment builders", and that the platform records actual vs desired time per frame. [Anwyl-Irvine et al. 2020, Behav Res Methods 52:388-407, "Timing control", https://pmc.ncbi.nlm.nih.gov/articles/PMC7005094/; verified as quoted, claim of uniqueness is the authors' own and is contradicted for lab.js by the code above]
- **RT**: "Whenever a new screen is displayed in Gorilla, a timestamp is recorded using `performance.now()`. When a response is recorded ... a second timestamp is taken, and the reaction time is then the difference between the two." [vendor, same support page, "Measuring Reaction Times"]. Assets are pre-cached a few trials ahead. Gorilla recommends durations that are multiples of 16.667 ms. [verified in paper]

## 4. Implications for the rewrite (inference, not source claims)

- If the design wants frame-accurate durations and a frame-referenced RT clock start, two of the three libraries read (lab.js and Gorilla) do it with rAF; stock jsPsych (v6 in these studies, `setTimeout` in current main per jspsych.md) does not. A custom plugin timing display with rAF and stamping RT from the first painted frame is the route, as jspsych.md already notes.
- Expect absolute RT error of tens of ms and device-specific bias in any browser; both papers tell researchers to validate on their own stimuli and hardware, and to use within-subject contrasts.
- Anwyl-Irvine's jsPsych 6.0.5 numbers (visual duration +26 ms mean, SD 17 ms; RT delay 87 ms, SD 15 ms) were the worst of the four platforms on duration; Bridges' jsPsych 6.0 figures (RT lag about 34 ms, RT SD about 4.8 ms, visual-duration bias about +5 ms) are far better. Whether jsPsych 7/8 changed behaviour is not covered by either paper. [unverified for current jsPsych]

## 5. Not retrieved

- peerj.com article page (403); numbers come from PMC and the PsychoPy-hosted table, which agree.
- Bridges Table 2 (lab packages) and Figures 1 and 2 were not transcribed; OSF raw data not opened.
- No peer-reviewed timing study of jsPsych 7/8 was found in this session. Pronk et al. 2020 (Behav Res Methods), Pinet et al. 2017 and de Leeuw and Motz 2016 were not read in full (see jspsych.md).
- PsychoJS Builder-generated routine code (frame-count start/stop logic) and Gorilla internals were not read.
