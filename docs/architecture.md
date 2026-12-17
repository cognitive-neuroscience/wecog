# wecog2.0 architecture

Terms follow [GLOSSARY.md](../GLOSSARY.md). Decisions: [ADR 0019](adr/0019-monorepo-organised-by-what-runs-then-by-domain.md), [ADR 0020](adr/0020-plain-sql-on-postgresql-behind-a-data-layer.md), [ADR 0021](adr/0021-better-auth-for-researcher-login.md). Specs live in [specs/](specs/).

## Stack

| Area               | Choice                                                                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime            | Node 24 (long-term support)                                                                                                                                           |
| Monorepo           | pnpm workspaces, Turborepo for running builds and tests                                                                                                               |
| Language           | TypeScript, strict mode everywhere                                                                                                                                    |
| Web apps           | React, built with Vite, no server-side rendering. React Router for pages. TanStack Query for Researcher screens.                                                      |
| Tasks              | jsPsych 8, through the task kit                                                                                                                                       |
| API server         | Fastify, plain JSON over HTTP                                                                                                                                         |
| Database           | PostgreSQL                                                                                                                                                            |
| Database access    | Plain SQL through the `pg` driver, only inside each domain's data layer. No ORM.                                                                                      |
| Migrations         | Numbered plain `.sql` files, run by a small SQL migration runner chosen when building                                                                                 |
| Interface text     | i18next translation files in `ui`, one per language (English and French in v1), typed so a missing line fails the build. Shipped with the app, not stored as Content. |
| Data-shape checks  | Zod, shared by client and server. Bundles export their config schema as JSON Schema.                                                                                  |
| Login              | Better Auth for Researchers. Our own signed token for Participants.                                                                                                   |
| Ids                | UUIDv7 inside the database. Short random codes (nanoid, about 10 characters) where people see or type an id.                                                          |
| Tests              | Vitest for unit and integration tests, against a real PostgreSQL in Docker. Playwright for end-to-end tests and the Task test harness in Chrome, Firefox and Safari.  |
| Lint and format    | ESLint and Prettier                                                                                                                                                   |
| Error reports      | Sentry (hosted). Never receives external ids. Error history kept 90 days.                                                                                             |
| Bundles and assets | Stored on the server's disk, named by hash, served with "never changes" caching, and included in backups                                                              |

## Layout

Top-level folders split by what runs. Inside each, folders split by domain, named with the glossary's words. A domain folder holds its routes, rules, queries and tests together.

```
apps/
  api/src/
    studies/        Studies, Study Snapshots, Steps
    sessions/       entry, resume, Participant token, Session moves
    step-runs/      batches, leases, final tally, Block checkpoints, StepRun Events
    manifests/      Bundles, Manifests, Content, stimuliSource
    access/         login, roles, Study Members, the policy layer
    audit/          the Audit Log
    exports/
    db/             connection, database roles, migrations
  participant/src/
    entry/  consent/  task-host/  completion/
  researcher/src/
    studies/  data/  people/  admin/
packages/
  shared/src/       the same domain folders: types and Zod schemas
  task-kit/         timing, recordTrial, finishBlock, seed, context
  session-client/   buffers, sends and confirms a StepRun's data
  ui/               shared components and interface translations
tasks/
  stroop/  consent/  info-display/
tools/
  release/          builds a Task's Bundle and uploads it
  migrate-stroop/   the legacy Stroop migration
```

Every app, package and domain folder has a short README: what lives there, which ADRs and specs apply, and what not to do. The repo's CLAUDE.md links to them.

## Boundaries

- A Task depends only on `task-kit` and `shared`. It never imports an app, never talks to the network and never uses React.
- `task-kit` and `session-client` are plain TypeScript with no React.
- The Participant app loads a Task's Bundle at runtime from the Manifest. Task code is never built into the app.
- The two web apps never import each other. Shared screen parts go in `ui`.
- The API never imports browser packages. Client and server share only `shared`.
- Only a domain's data layer writes SQL. Routes and rules call data-layer functions and never see SQL or the `pg` driver, so the database tool can be swapped later.
- Every permission check goes through the policy layer in `access/` (ADR 0016).
- The domain folders match across `api`, `shared` and the apps, so one domain's work stays in a few matching folders.

## Database roles

| Role     | Can do                                                                               | Used by                               |
| -------- | ------------------------------------------------------------------------------------ | ------------------------------------- |
| app      | Read, and insert only into Trials, StepRun Events, the raw archive and the Audit Log | The API                               |
| deleter  | Delete a Participant's data                                                          | The ethics deletion action only       |
| migrator | Change the schema, and write migrated legacy data                                    | Migrations and `tools/migrate-stroop` |

## How a Step runs

1. The Participant enters a Study link and their external id. The API finds or creates the Participant and Session, and sets the Participant token.
2. The API works out the next Step and starts or resumes its StepRun, writing the Provenance Record and a lease.
3. The Participant app loads the Step's Bundle and Content and mounts the Task in a container.
4. The Task records Trials through the task kit. The session client sends them in batches, and the API checks and saves each batch.
5. At the end, the server checks every StepRun's final tally and issues the completion code.

## Open

- The SQL migration runner, the exact Sentry setup and the per-account lockout code: chosen when building.
- Hosting, deploys and backups: hosting ticket.
