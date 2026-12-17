# @wecog/api

The Fastify API server. It owns all writes to the database, writes the Provenance Record for each StepRun, checks and saves Trial batches, and runs every permission check.

Right now it only has `GET /health`.

- `src/app.ts` builds the Fastify app. Tests call `buildApp()` and use `app.inject`, so no port is opened.
- `src/server.ts` starts it. `src/config.ts` reads where it listens from two environment variables:
  - `PORT`: default 3000. Anything that is not a whole number from 1 to 65535 stops the server with an error.
  - `API_HOST`: default `127.0.0.1`, so only this machine can reach it. Set `API_HOST=0.0.0.0` to accept outside connections, for example in a container. It is not called `HOST` because some shells set `HOST` to the machine's name.
- `pnpm dev` runs it with `tsx watch`. `pnpm build` bundles it into `dist/` with tsdown, and `pnpm start` runs the bundle (`dist/server.mjs`).

Domain folders will go in `src/` (`studies`, `sessions`, `step-runs`, `manifests`, `access`, `audit`, `exports`, `db`), each holding its routes, rules, queries and tests.

## Applies

ADRs 0001, 0002, 0005, 0006, 0008, 0011, 0012 (which replaces 0007), 0014, 0015, 0016, 0017, 0019, 0020, 0021, 0022. Specs: data-model, provenance, reliability, access.

## Do not

- Import browser packages or anything from the web apps. Share code with clients only through `@wecog/shared`.
- Write SQL outside a domain's data layer, or let routes see the `pg` driver.
- Check permissions anywhere but the policy layer in `src/access/`.
