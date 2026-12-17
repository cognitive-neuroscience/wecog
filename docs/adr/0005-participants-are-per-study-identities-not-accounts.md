---
status: accepted
---

# In v1, Participants are per-Study identities with no account

A Participant is one `non_account_participants` row per Study and external id (for example a Prolific id), with a hidden internal id behind it, and has no credentials. `users` is the generic table for people who log in: Researchers and the Platform Administrator today. Legacy squeezed both kinds into one column with no foreign key to either user table. Keeping them apart means the same external id in two Studies is two Participants, and a Researcher can also be a Participant just by using an external id, with no account link needed.

## Consequences

- Account-based Participants will be added later as rows in `users`, with no change to `non_account_participants`. Sessions will then reference either kind of Participant, and that is designed when they are added.
- Participant identity is the unauthenticated external id, so anyone who knows it can resume that Participant's Session. v1 accepts this, reads the id from the entry link when present and asks for confirmation when it is typed.
- Researchers belong to one Organization in v1, stored as columns on the account.
