# @wecog/api

The Fastify API server. It owns all writes to the database, writes the Provenance Record for each StepRun, checks and saves Trial batches, and runs every permission check.

Right now it only has `GET /health`.

- `src/app.ts` builds the Fastify app. Tests call `buildApp()` and use `app.inject`, so no port is opened.
- `src/server.ts` starts it on `PORT` (default 3000).
- `pnpm dev` runs it with `tsx watch`. `pnpm build` bundles it into `dist/` with tsdown, and `pnpm start` runs the bundle.

Domain folders will go in `src/` (`studies`, `sessions`, `step-runs`, `manifests`, `access`, `audit`, `exports`, `db`), each holding its routes, rules, queries and tests.

## Applies

ADRs 0001, 0002, 0005, 0006, 0011, 0014, 0015, 0016, 0017, 0019, 0020, 0021, 0022. Specs: data-model, provenance, reliability, access.

## Do not

- Import browser packages or anything from the web apps. Share code with clients only through `@wecog/shared`.
- Write SQL outside a domain's data layer, or let routes see the `pg` driver.
- Check permissions anywhere but the policy layer in `src/access/`.
