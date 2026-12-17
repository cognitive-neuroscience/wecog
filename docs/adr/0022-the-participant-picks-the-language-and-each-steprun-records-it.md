---
status: accepted
---

# The Participant picks the language, and each StepRun records it

Earlier docs had each Step pin a single stepLanguage, so the Study decided the language and a bilingual Study would have needed two Studies. Now the Participant picks a language once, in the app. That choice is also the interfaceLanguage. A Step's supported languages are the languages its Manifest's Content Version has text for, and a Researcher may narrow them for that Step. Each Step runs in the Participant's language if it is supported. If not, the Participant is asked to pick one of that Step's supported languages before it starts. The language actually used is recorded on the StepRun as its stepLanguage, in the Provenance Record.

## Considered Options

- **The Study pins one stepLanguage per Step**: rejected, because a Montreal lab runs the same Study in English and French, and splitting it in two splits the data.

## Consequences

- `snapshot_steps` holds an optional list of allowed languages instead of one stepLanguage. Empty means every language in the Content Version.
- Publishing checks that every Step allows at least one language its Content has text for.
- stepLanguage is now a fact about a StepRun, not a setting on a Step. Provenance is unchanged, because it already recorded stepLanguage per StepRun.
- ADR 0008's rule "a Study cannot pin a stepLanguage its Content has no text for" becomes "a Step cannot allow a language its Content has no text for".
