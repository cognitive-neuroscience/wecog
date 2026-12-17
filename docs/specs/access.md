# Access control spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decisions: [ADR 0016](../adr/0016-permissions-are-checked-per-object-in-one-server-policy-layer.md), [ADR 0017](../adr/0017-one-append-only-audit-log-for-researcher-and-admin-actions.md), [ADR 0005](../adr/0005-participants-are-per-study-identities-not-accounts.md).

## What legacy got wrong

- Casbin checked roles against routes only ("can a Member call this route?"), never "is this your Study?". Object checks were hand-written and uneven.
- The server trusted user ids sent in the request body.
- `GET /studies/{id}` was open to anyone and returned full Task configs.
- The Guest role was meant to be read-only but could write in places.
- There was no audit log.

## Roles

| Who                        | Can do                                                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Organization Guest**     | See their Organization's Studies and how they are set up. No Participant data. Changes nothing.                                                                         |
| **Organization Member**    | Create and edit Studies, publish Snapshots, preview, and view and export data, for the Studies they are a Study Member of.                                              |
| **Organization Admin**     | Everything a Member can do, for every Study in the Organization. Also manages Researchers and their roles, deletes data, and moves Sessions between Snapshots.          |
| **Platform Administrator** | Everything, everywhere. Also manages Organizations, uploads Bundles, creates Manifests, publishes platform Content and stimuliSource Versions, and deprecates versions. |

## Study membership

- Each Study has a list of Study Members. The Researcher who creates a Study is its first Study Member.
- An Organization Member sees, edits and accesses data only for Studies they are a Study Member of. Organization Admins see every Study in their Organization.
- The Study's creator and Organization Admins can add and remove Study Members. Only Researchers in the same Organization can be added.
- This lets the platform match an ethics protocol that names who may access a Study's data.

## Code and content releases (v1)

- Only the Platform Administrator uploads Bundles, creates Manifests, publishes Content and stimuliSource Versions, and deprecates versions.
- The release command uploads with a Platform Administrator API token.
- Organizations creating their own Content and Manifests waits for the v3 editor. Who deprecates an Organization's own Content is decided then.

## How checks are enforced

- Every API call checks both the role and the specific object, for example "this Study is in my Organization and I am a Study Member".
- All checks live in one policy layer on the server. Route handlers call it and never check permissions by hand.
- Who is calling always comes from the login token, never from the request body or URL.
- Anything not explicitly allowed is denied.
- Every route has a test that lists who is allowed in and checks that everyone else is refused.

## Researcher login

- Email and password. Passwords are stored hashed with a slow password hash. Reset is by an emailed link.
- The login lives in an HttpOnly, Secure cookie (page scripts cannot read it), with CSRF protection.
- **Blocking password guessing:**
  - After 5 failed logins on one account within 15 minutes, that account is locked for 15 minutes. Each further lockout doubles the wait.
  - Each IP address is also limited in how many logins it can try, across all accounts, so one machine can't try a few guesses on many accounts.
  - The lock is temporary, never permanent. A permanent lock would let anyone shut a Researcher out just by typing wrong passwords on purpose.
  - The account owner is emailed when their account locks. A password reset by emailed link unlocks it, and the Platform Administrator can unlock it too.
  - The login page says the same thing for a wrong email as for a wrong password, so guessers can't learn which emails have accounts.
  - The exact numbers can be tuned when building.
- If a login expires while a Researcher is working, they are sent to the login page and returned to where they were. Unsaved edits to a draft are the editor's concern and are decided with it.
- Later, not v1: two-step login, and "Sign in with Microsoft" for institutions such as McGill.

## Participant access

- When a Participant enters a Study with their external id, the server issues a Participant token: a signed JWT in an HttpOnly, Secure cookie. It holds the Session, the current StepRun, the Study, the lease number and an expiry time.
- The token lets the browser write only its own StepRuns in that one Study. The server still runs the ownership and lease checks from [reliability.md](reliability.md).
- The token refreshes with each confirmed batch, so it only expires after a long time with no activity. The exact time is set when building.
- If it expires mid-Task, the session client keeps the buffered data and shows the reconnecting screen with a prompt to enter the external id again. Entering it resumes with a new lease, and the buffered data is sent.
- **The token does not prove who the person is.** Anyone who knows an external id can still enter as that Participant. The token limits what one browser can touch, and keeps the external id out of every request after entry. Real proof of identity, such as a signed link from Prolific, belongs to the recruitment and entry work.
- The public Study entry page shows only the minimum: title, consent and language choice. It never shows Task configs or other Study setup.

## Data access

- Trial data, StepRun events, Provenance Records and exports follow the same rule: Study Members and Organization Admins of that Study's Organization, and the Platform Administrator.
- Organization Guests never see Participant data.
- Sentry is for developers and the Platform Administrator only. It never receives the external id, only the StepRun id.

## Deleting a Participant

- An Organization Admin (for their own Organization) or the Platform Administrator can delete a Participant.
- Everything goes: the `non_account_participants` row, the Session, StepRuns, leases, Block checkpoints, Trials, StepRun events and the raw archive.
- Deletion runs through a separate privileged database role, because the application role cannot delete these tables (ADR 0006).
- The audit-log entry keeps only the internal id and counts, never the external id, because keeping the Prolific id would undo the deletion.
- Backups still hold the data until they rotate out. The hosting work sets that window, and consent should say so.

## Audit log

One append-only log for the whole platform, recording what Researchers and admins do. What Participants do goes in each StepRun's event log instead (ADR 0011).

- **Logged:** data exports, deletions, Session moves, Study status changes, account lockouts and unlocks, Snapshot publishes, Manifest, Content and stimuliSource changes and deprecations, role and Study Member changes, and logins (successful and failed).
- **Not logged:** page views and reads other than exports.
- **Each entry:** when, who (the `users` row), what action, the Organization, the Study, and the target (such as a Session or StepRun) by internal id, plus a small details object (counts, or the old and new Snapshot). Never an external id.
- **Rules:** nothing is ever changed or deleted, enforced by the database role as for Trials. Entries survive the deletion of what they describe.
- **Who reads it:** Organization Admins see their Organization's entries. The Platform Administrator sees all.
- **v1 has no screen for it.** It is stored and queryable. A viewer comes with the v4 dashboards.

## Open for other tickets

- Reading the external id from the entry link instead of typing it, and signed entry links: recruitment and entry.
- How long backups keep deleted data: hosting and backups.
- Exact token lifetimes and rate limits: set when building.
- Two-step login and Microsoft sign-in: later.
- Researcher login uses Better Auth (ADR 0021). It handles proving who someone is. The policy layer in ADR 0016 stays ours. If no Better Auth plugin covers per-account lockout, we add it through its hooks.
