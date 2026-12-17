# wecog

pnpm workspace with Turborepo. Node 24, TypeScript strict everywhere.

## Commands

Run from the repo root: `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check`. Use `pnpm --filter @wecog/<name> <command>` for one app or package.

## Design docs

The ADRs, specs, architecture doc and glossary live outside this repo, in the Google Drive folder `Nick Work/Clients/Sharplab/Projects/wecog2.0`. Inside it are `docs/architecture.md`, `docs/adr/` and `docs/specs/`, and `GLOSSARY.md` sits at the folder root, not in `docs/`. Read the ones a change touches before changing code. Name things with the glossary's words.

## Layout

- `apps/`: what runs. `api`, `participant`, `researcher`.
- `packages/`: shared code. `shared`, `task-kit`, `session-client`, `ui`.
- `tasks/`: one package per Task. `tools/`: release and migration scripts.
- Inside each, folders split by domain with the glossary's words (`studies`, `sessions`, `step-runs`, `manifests`, `access`, `audit`), and the names match across the API, `shared` and the apps (ADR 0019).

Every app and package has a README saying what lives there, which ADRs and specs apply and what not to do. Read it before working there:
[api](apps/api/README.md), [participant](apps/participant/README.md), [researcher](apps/researcher/README.md), [shared](packages/shared/README.md), [task-kit](packages/task-kit/README.md), [session-client](packages/session-client/README.md), [ui](packages/ui/README.md), [tasks](tasks/README.md), [tools](tools/README.md).

## Boundaries

- A Task depends only on `task-kit` and `shared`. It never imports an app, never talks to the network and never uses React.
- `task-kit` and `session-client` are plain TypeScript with no React.
- The Participant app loads a Task's Bundle at runtime from the Manifest. Never build Task code into the app.
- The two web apps never import each other. Shared screen parts go in `ui`.
- The API never imports browser packages. Client and server share only `shared`.
- Only a domain's data layer writes SQL. Routes and rules call data-layer functions and never see SQL or the `pg` driver.
- Every permission check goes through the policy layer in `apps/api/src/access/` (ADR 0016).

## Packages

Internal packages export their TypeScript source (`exports` points at `src/index.ts`). Vite and Vitest compile it directly, and the API build bundles it with tsdown. Packages have no build step.

The `transit` task in `turbo.json` does nothing itself. `lint`, `typecheck` and `test` depend on it so a package re-runs them when a package it uses changes, without waiting for a build.
