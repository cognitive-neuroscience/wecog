---
status: accepted
---

# Every StepRun carries a server-written, immutable Provenance Record

Legacy data records no snapshot, build, seed or counterbalance condition, so a data point cannot be traced to what produced it. Every StepRun now has one Provenance Record (Trials carry none of their own), written by the server when the StepRun starts and derived from the Study Snapshot, so a client cannot claim other versions. The client only attests the hash of the Bundle it actually loaded and its environment, and the server flags a mismatch.

## Considered Options

- **Provenance on the Session only**: rejected, because code, content and language are exercised per Step, not per Session.
- **Provenance on every Trial**: rejected as redundant; Trials inherit it through their StepRun.
- **Client-supplied provenance**: rejected, because a client could report versions it did not run.

## Consequences

- A Bundle can only be released from a tagged, clean commit, and so can only back a Manifest then. Development builds are flagged unreleasable and cannot be pinned by a Study Snapshot.
- Verification recomputes hashes from the stored Bundle, assets, Content Version and stimuliSource Version and compares them to the Provenance Record. There is no cryptographic signing in v1, because Bundles are built locally.
