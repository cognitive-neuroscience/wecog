# Task contract spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0003](../adr/0003-framework-agnostic-task-contract.md), [ADR 0012](../adr/0012-manifest-pins-everything-a-task-needs.md). Provenance: [provenance.md](provenance.md).

## Shape

A Task version is a Manifest: a Bundle, a config, a Content Version and, optionally, a stimuliSource Version. The host can build the whole Task from the Manifest alone, plus the StepRun's stepLanguage. Questionnaires, info displays and consent forms are Tasks of the same shape. A Bundle exports a function that the **host** (the React app) calls with:

- a container to render into (a DOM node, or the document of an iframe);
- a context: the config, the stepLanguage, the Content, the stimuliSource (if the Task has one), the seed and counterbalance condition, and the resume point (last completed Block and its saved state, if any).

The function returns a handle the host can use to abort the Task. The contract exposes no React or jsPsych types.

## Events

The Task emits plain, serializable events to the host and receives nothing else:

- Trial recorded
- Block finished (a save point)
- Task finished
- Task error
- Task milestone (for example an instruction viewed)

The host itself records interaction events (key presses, clicks, focus and connection changes) into the StepRun's event log, as in [timing.md](timing.md).
Exact event shapes are in [data-model.md](data-model.md).

## What the Task calls

A Task makes only these calls, through the task kit ([ADR 0013](../adr/0013-tasks-save-through-a-shared-task-kit-and-a-plain-session-client.md)):

- `recordTrial(data)`: fire-and-forget. The Task never waits for the server.
- `await finishBlock(state?)`: returns when the Block's data is confirmed and the way is clear. If the connection is down it just takes longer. The optional `state` is a small piece of the Task's own memory to carry into later Blocks, such as a running score or a difficulty level (see Block state below).
- `milestone(name)`: optional.

The only thing that comes back to the Task is the resume point, handed over at the start.

## Blocks in jsPsych

The Task author wraps each part of the timeline in the task kit's helper, for example `block('practice', [...trials])`. The helper:

- records each Trial automatically from jsPsych's trial data;
- adds an invisible wait step at the end of the Block, so the next Block starts only once `finishBlock` returns;
- on resume, skips Blocks that are already done and hands back their saved state.

The author writes no saving or resume code.

## Block state

- A Task may pass a small state object to `finishBlock(state)`. It is stored with the Block checkpoint and given back on resume and to later Blocks.
- The Bundle declares the shape of this state as a schema, and the server checks it. It is capped at about 64 KB.
- Stroop passes no state.

## Seeds

- The server gives each StepRun one random seed and records it in the Provenance Record.
- Each Block attempt works out its own seed from the StepRun seed, the Block number and the attempt number. The task kit does this and hands the Task the Block's seed.
- So a restarted Block draws fresh Trials, every attempt can be regenerated exactly, and resuming at a later Block needs no replay of earlier ones.

## Responsibilities

**Host**

- Persistence, buffering, retries and resume. The Task never touches the network.
- Everything outside the container: layout, progress, error banners, teardown.
- Creating the StepRun and its Provenance Record.

**Task**

- Everything inside the container.
- All randomness comes from the provided seed. It never calls `Math.random`.
- It picks and orders stimuli from the stimuliSource deterministically, using the seed and counterbalance condition.
- Internal phases (instructions between Blocks, practice versus main) are private. The host sees only Blocks, Trials and finish.

## Config, Content and stimuliSource

- Config is a separate immutable JSON pinned with the Bundle in a Manifest ([ADR 0012](../adr/0012-manifest-pins-everything-a-task-needs.md)). It holds parameters such as trial counts and durations.
- Content is the instructions, items and translations. It has a schema, and the server validates it when a Content Version is published.
- A stimuliSource is the base data the Task draws stimuli from, and any mapping from a counterbalance condition to a pool. It has its own schema, validated when a stimuliSource Version is published. It is optional.
- A Bundle declares a schema for each of the three, plus one for its Block state. The platform validates them together when a Manifest is created. A change to any of them is a new Manifest.

## Resume

Resume is by Block. A Participant who leaves mid-Block restarts that Block. There is no mid-Trial resume.

## Shared components

Shared components are workspace packages compiled into each Bundle at build time. Their versions are listed in the Manifest. A shared package is created only when a second Task needs it.

## Mounting

Tasks are mounted in a plain DOM container in v1. The contract requires only that host and Task communicate by plain data, so an iframe remains possible later.

## Testing

A small contract test harness runs in CI for each Task. It checks that the Task follows the contract, emits the expected events, repeats the same Trials for the same seed, and matches its Content and stimuliSource schemas. It is not a gate on creating a Manifest and does not prove timing.

## Open for other tickets

- Event and Trial shapes: [data-model.md](data-model.md).
- Retry behaviour: [reliability.md](reliability.md).
- Content, stimuliSource and config schemas are written in Zod and exported as JSON Schema ([architecture.md](../architecture.md)).
