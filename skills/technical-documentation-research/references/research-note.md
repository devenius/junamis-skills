# Research note format

## When to load this reference

Load when writing the research note, reviewing one, or deciding how much detail belongs in the summary.

## Note structure

Use the repository's path and naming convention. When none exists, propose `docs/research/<YYYY-MM-DD>-<slug>.md` and write only there.

```markdown
# <Question as a title>

Asked: <YYYY-MM-DD>
Version context: <project version, platform, relevant dependency versions>
Decision at stake: <one line, or "context only">

## Summary

<At most 120 words. The answer, the confidence, and the main caveat.>

## Answer

<Two to five sentences. What is true for this version, and what would change it.>

## Evidence

- <Claim> — <source title>, <URL>, <published or updated date>, documents <version>.
- <Claim> — <repository file:line or command and output>, verified <date>.

## Unverified

- <Statement you could not confirm from a primary source, and why.>

## Not checked

- <Out-of-scope area, unreachable source, or environment not tested.>

## Recommendation

<Conditional: if <condition>, then <action>. Otherwise <alternative>. Or "No recommendation; evidence is insufficient.">
```

## Writing rules

- **Lead with the answer.** A reader who stops after the summary should still know what to do.
- **One claim per evidence line.** Do not hide three facts behind one link.
- **Date everything.** A source without a date is a weak source; say so.
- **Name the version.** "Current docs" is not a version.
- **Keep the summary under 120 words.** If it needs more, the question is probably two questions.
- **Do not paste the whole page.** Quote the sentence that supports the claim.
- **Keep unverified and not-checked sections even when short.** They are the honest boundary of the work.
- **Do not recommend when evidence is insufficient.** "Not enough evidence" is a valid answer.

## Example evidence lines

The examples below are illustrative; the URLs, versions and values are placeholders, not verified findings.

Good:

- `select_for_update` supports `skip_locked` on PostgreSQL — Django 3.2 documentation, https://docs.djangoproject.com/en/3.2/ref/models/querysets/#select-for-update, accessed 2026-12-07, documents 3.2.
- The `retry` option defaults to three in the installed client — `node_modules/<pkg>/dist/config.js:41`, read 2026-12-07, package 4.2.1.

Weak:

- "The docs say it is supported." (No page, no version, no date.)
- "A blog post confirms it." (Secondary, undated, not decision-grade.)
- "Search results show many examples." (Snippets are not sources.)

## Review checklist

- The question and version context are unambiguous.
- The summary alone answers the question.
- Each evidence line names a source and a date and was opened.
- Decision-affecting claims have independent support or a stated reason.
- Inference is labeled, not disguised as fact.
- Unverified and not-checked are present.
- No secret, private code or customer data appears.
- The recommendation is conditional and does not pretend to be a decision.

## Sources

- Diátaxis, https://diataxis.fr/, checked 2026-12, for separating reference evidence from explanation.
- Google developer documentation style guide, https://developers.google.com/style, checked 2026-12, for concise technical prose.
