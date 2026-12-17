---
status: accepted
---

# Better Auth for Researcher login

Researcher login uses Better Auth rather than code we write ourselves. It is a TypeScript library that runs on our own server and PostgreSQL, so Researcher accounts never leave our infrastructure. It covers email and password, reset by email, rate limits, and has add-ons for two-step login and Microsoft sign-in for later. Better Auth handles who someone is. What they may do stays in our own policy layer (ADR 0016). Participants do not use Better Auth, because they are not accounts. They get our own signed token (see the access spec).

## Considered Options

- **A self-hosted identity server (Keycloak, Authentik, Zitadel)**: the most proven option, with lockout built in, but it is another server to run and patch, with separate login pages.
- **A hosted service (Clerk, Auth0, WorkOS)**: the least work, but Researcher accounts would sit on another company's servers, at a monthly cost.
- **Auth.js**: built around Next.js and discourages passwords.
- **Lucia**: deprecated in March 2025.
- **Our own code**: rejected, because login has too many easy-to-miss security details.

## Consequences

- Per-account lockout from the access spec is not confirmed as built in. If no Better Auth plugin covers it, we add it through its hooks.
- Better Auth's tables are mapped onto our `users` table and its own session tables.
- Better Auth is young and changes fast, so its version is pinned and upgrades are deliberate.
