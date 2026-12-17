# UX principles

Terms follow [GLOSSARY.md](../../GLOSSARY.md). Decided with a clickable prototype: [ux-flow-prototype.html](../prototypes/ux-flow-prototype.html) (throwaway, opens in any browser). Related: [reliability.md](reliability.md), [access.md](access.md), [ADR 0022](../adr/0022-the-participant-picks-the-language-and-each-steprun-records-it.md).

## Participants

### Devices

- **Computers only in v1.** If a phone or tablet is detected, the Participant is stopped at entry, before consent, with a message asking them to come back on a computer. Nothing is recorded beyond the visit.
- Detection uses the browser's own signals (device type, touch support, screen size). It can't be perfect, so the client environment saved with each lease is the record.
- Phones may be allowed in a later version.

### Language

- The Participant picks a language once, in the app. It is also the language of the platform's own buttons. The Study can preselect one.
- Each Step runs in that language if its Content has it, within any narrowing the Researcher set.
- If a Step doesn't support it, the Participant sees "This part isn't available in [language]. Please pick one to continue", with only that Step's languages.
- The language actually used is recorded on each StepRun.

### Entry and resume

- The external id comes from the link. The Participant only types it if the link didn't carry one.
- Coming back shows "Welcome back, you'll continue at [Step and Block]" before anything starts. An unfinished Block restarts from its beginning.

### Consent

- "I agree" and "I do not agree" are two equal buttons. Saying no is as easy as saying yes.
- The consent text says what is recorded: keypresses and timing, and no mouse movement or typed text.
- Declining ends politely, asks the Participant to return the study on Prolific so their place frees up, and sends them back with the Study's "no consent" code. Only the decision is saved.

### Progress

- Nothing distracting while Trials run: no progress bar, buttons or banners during a Block.
- Progress ("Step 2 of 3 · Practice") shows on screens between Blocks and Steps.

### Errors and waiting

- Only three states: **normal** (saving is silent), **reconnecting** (a calm pause that says progress is safe) and **can't continue** (a short reference code and a retry).
- The word "Error" is never shown when the data is saved.

### Finishing

- The completion code (or the redirect back to Prolific) appears only after the server has confirmed every StepRun.
- The code screen has a copy button and a "return to Prolific" button.

## Study status

| Status            | New Participants     | Participants already in a Session                                                                     |
| ----------------- | -------------------- | ----------------------------------------------------------------------------------------------------- |
| **Open**          | Can start            | Continue                                                                                              |
| **Closed to new** | Turned away politely | Can finish                                                                                            |
| **Closed**        | Turned away politely | Stopped at their next Step with "This study has ended, thank you for your time". Data so far is kept. |

Changing status is a Researcher action written to the Audit Log.

## Researchers

- **One clear path:** build the draft, publish a Snapshot, open the Study, watch it, export. Preview is available at any time but not required.
- **Publishing asks first:** "Are you sure you want to publish?", with a plain description: this freezes the current draft as a new version, new Participants get it, and people already in a Session stay on the version they started.
- **Checks run at publish and say exactly what to fix,** such as "Step 3 has no French text".
- **Published means frozen.** Editing always happens on the draft, and the screen says which Snapshot is live.
- **Preview runs the real flow as a test Session,** kept out of exports.
- **Destructive actions** (deleting data, moving Sessions) ask for the item's name to be typed, and are written to the Audit Log.
- **The dashboard shows three states:** in progress, abandoned and completed.

## Open for other work

- Prolific completion codes per outcome (completed, no consent, and later others), entered by the Researcher from Prolific: recruitment and entry.
- Visual design and the component library: when building.
