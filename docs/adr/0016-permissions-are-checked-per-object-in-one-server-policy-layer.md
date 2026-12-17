---
status: accepted
---

# Permissions are checked per object in one server policy layer

Legacy used casbin to check a role against a route, so it could say "a Member may call this route" but not "this is your Study". The object checks that mattered were written by hand in some handlers and missing from others, and the server trusted user ids sent in the request body. Now every API call checks both the role and the specific object (Organization, Study, StepRun), in one policy layer on the server that route handlers call. Who is calling always comes from the login token. Anything not explicitly allowed is denied, and every route has a test listing who is allowed in. Organization Members reach only Studies they are Study Members of, which lets the platform match an ethics protocol that names who may see a Study's data.

## Considered Options

- **Route-level role checks, as in legacy**: rejected, because they cannot express "your own Study" and that gap is where legacy leaked.
- **Organization roles only, no Study membership**: rejected, because every Member would see every Study's Participant data.

## Consequences

- Adding a route means adding its policy rule and its access test.
- Participant tokens are scoped to one Session and its StepRuns. They limit what a browser can write, but they do not prove who the person is.
