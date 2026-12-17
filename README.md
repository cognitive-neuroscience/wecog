# wecog

A platform for Researchers to build and run Studies made of web-based Tasks, and to trace every recorded Trial back to the exact code, Content and language that produced it.

This is a pnpm workspace run with Turborepo. Right now every app and package is a hello world.

## Quick start

You need Node 24 (the version is in `.nvmrc`, so `fnm use` or `nvm use` picks it up) and pnpm through corepack. Corepack is a tool that ships with Node and installs the exact pnpm version named in `package.json`, so everyone uses the same one.

```sh
corepack enable
pnpm install
pnpm dev
```

`pnpm dev` starts all three apps:

- API on http://127.0.0.1:3000 (try `/health`)
- Participant app on http://localhost:5173
- Researcher app on http://localhost:5174

## Commands

Run these from the repo root. Turborepo runs each one in every app and package that has it.

| Command             | What it does                      |
| ------------------- | --------------------------------- |
| `pnpm dev`          | Starts the apps in watch mode     |
| `pnpm build`        | Builds the apps into `dist/`      |
| `pnpm lint`         | Runs ESLint                       |
| `pnpm typecheck`    | Runs the TypeScript compiler      |
| `pnpm test`         | Runs the Vitest tests             |
| `pnpm format`       | Formats every file with Prettier  |
| `pnpm format:check` | Checks formatting without writing |

To run one command in one place, filter by package name, for example `pnpm --filter @wecog/api test`.

## Layout

| Folder                    | What lives there                                         |
| ------------------------- | -------------------------------------------------------- |
| `apps/api`                | The Fastify API server                                   |
| `apps/participant`        | The Participant web app, which hosts Tasks               |
| `apps/researcher`         | The Researcher web app                                   |
| `packages/shared`         | Types and data-shape checks shared by clients and server |
| `packages/task-kit`       | The Task Kit every Task uses to time and record Trials   |
| `packages/session-client` | The Session Client that sends and confirms StepRun data  |
| `packages/ui`             | Shared screen parts and interface translations           |
| `tasks/`                  | One package per Task, each built into a Bundle           |
| `tools/`                  | Release and migration scripts                            |

Each folder has its own README. Design decisions (ADRs), specs and the glossary live in [`docs/`](docs/) and [`GLOSSARY.md`](GLOSSARY.md).
