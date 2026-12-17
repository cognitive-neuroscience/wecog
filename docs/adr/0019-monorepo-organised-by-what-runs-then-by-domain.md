---
status: accepted
---

# Monorepo organised by what runs, then by domain

The repo is a pnpm workspace run with Turborepo. Top-level folders split by what runs or ships:

- `apps/` holds three runnable apps: the Participant web app, the Researcher web app and the API.
- `packages/` holds shared code.
- `tasks/` holds one package per Task, each built into a Bundle.
- `tools/` holds the release and migration scripts.

Inside each, folders split by domain and use the glossary's words (`studies`, `sessions`, `step-runs`, `manifests`, `access`, `audit`), and the same names repeat across the API, `shared` and the apps. Each domain folder keeps its routes, rules, queries and tests together, with a short README. This lets a person or an AI agent work on one domain by opening a few matching folders.

## Considered Options

- **Folders by technical layer** (controllers, services, models): rejected, because one change spreads across many folders.
- **One package per domain holding both browser and server code**: rejected, because it mixes browser and server builds for little gain.
- **One web app for Participants and Researchers**: rejected, because the Participant app should stay small and fast mid-Task and carry no Researcher code.

## Consequences

- Task code is never built into the Participant app. It is loaded at runtime from the Manifest's Bundle.
- Import rules (see architecture.md) are checked by lint.
