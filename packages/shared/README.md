# @wecog/shared

Code shared by the web apps, the API and Tasks: types and Zod schemas, in the same domain folders as the API.

Right now it exports `appName` and `greeting()`, which every app uses to prove the workspace wiring.

## Applies

ADR 0019. Spec: data-model.

## Do not

- Import React, browser APIs or Node APIs. Everything here must run in the browser, on the server and inside a Task.
- Import any app or other package.
