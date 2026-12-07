# Privacy-safe test data

## When to load this reference

Load when deciding whether a dataset may be copied, when replacing a production or staging dump, when personal data appears in fixtures, snapshots or logs, or when writing the privacy evidence for a test-data decision. Classification policy and legal conclusions belong to `security-privacy`; this reference covers engineering technique.

## 1. Classify before copying

| Class | Examples | Test handling |
|---|---|---|
| Public | Country list, currency code, published catalog | May be copied or seeded |
| Internal | Feature flags, internal IDs, non-personal config | Use synthetic or non-sensitive values |
| Personal | Name, email, phone, address, IP, user agent | Synthesize; never copy from production |
| Sensitive | Health, financial account, precise location, identity document | Synthesize or omit; restrict access |
| Regulated | Data under a specific regime or contract | Follow `security-privacy`; do not decide here |
| Secret | Password, token, API key, private key | Never in fixtures; environment-provided |

If you cannot classify a field, treat it as personal until the owner confirms otherwise. Classification is a prerequisite, not a documentation afterthought.

## 2. Prefer synthesis

Synthesis creates values that are valid for the test without deriving from a real person.

| Field | Synthetic approach |
|---|---|
| Name | Faker or a fixed list of obviously fake names |
| Email | `user-<run>-<worker>@example.test` |
| Phone | Reserved or clearly invalid test range for the jurisdiction |
| Address | Fictional street, valid-looking postal code only if validation requires it |
| Date of birth | Fixed date that exercises the intended age band |
| Government ID | Format-valid fake value; never a real number |
| Payment card | Sandbox card from the payment provider; never a real card |
| IP address | Documentation ranges such as `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` |
| File | Generated text, PDF or image with no real content |

Synthesis must still satisfy validation. A fake postal code that fails the product's validator is not useful; choose a valid-shaped fake or relax the test's scope deliberately.

## 3. Masking and its limits

Masking transforms real data. It reduces exposure but does not automatically anonymize.

| Technique | Preserves | Risk |
|---|---|---|
| Replace with a constant | Column shape | Destroys uniqueness and relationships |
| Hash | Uniqueness and joins | Pseudonymous, not anonymous; dictionary and linkage attacks |
| Format-preserving encryption | Format and joins | Reversible with the key; key management is critical |
| Date shifting | Relative intervals | Rare dates and cross-dataset linkage can re-identify |
| Partial redaction | Some structure | Remaining combination may still identify |
| Synthetic replacement with a mapping table | Relationships | The mapping is sensitive and must be protected |
| Aggregation | Distribution | Small groups can re-identify |

Hashing an email or shifting a birth date is pseudonymization, not anonymization. Uniqueness is exactly what makes linkage possible. If the test only needs a valid user, synthesize; do not transform a real one.

## 4. Re-identification

A dataset can be re-identified through:

- a unique combination of quasi-identifiers (postal code, birth date, gender);
- cross-referencing with another dataset that shares a key or a rare value;
- a mapping table left accessible next to the masked data;
- free-text fields, support notes or file names that contain names;
- timestamps precise enough to isolate one person;
- small groups in an aggregated dataset;
- metadata, logs or backups outside the masked copy.

Test the combination, not one column at a time. Removing names while keeping a unique email, precise address and exact birth date is not de-identification.

## 5. Where personal data hides

| Location | Check |
|---|---|
| Fixtures and seed files | Names, emails, phones, addresses, tokens |
| Golden and snapshot files | Recorded responses and rendered pages |
| Test artifacts | Traces, screenshots, videos, HAR files, console logs |
| Database dumps and backups | Copies outside the test environment |
| Object storage | Uploaded files and generated exports |
| CI logs | Request bodies, headers, SQL parameters |
| Error trackers | Exception payloads and breadcrumbs |
| Documentation and examples | Realistic sample data copied from support tickets |
| Commit history | Deleted files still recoverable |

Artifacts are the most common leak because they are uploaded and shared for debugging. Redact authorization headers, cookies and known personal fields, restrict access and set a retention period.

## 6. Safe artifact handling

- Capture traces and videos only on failure or first retry where possible.
- Redact `Authorization`, `Cookie`, `Set-Cookie` and personal request bodies before upload.
- Use synthetic identities so a screenshot cannot show a real customer.
- Store artifacts in an access-controlled bucket with a bounded retention.
- Do not attach storage-state files, `.env` files or database dumps to a build.
- Treat a leaked artifact as an incident: remove it, restrict access, rotate exposed credentials and record the scope.

## 7. Secrets

- Never commit credentials, tokens, private keys or production connection strings.
- Provide secrets through the environment or a secret manager at run time.
- Use dedicated test credentials with minimal scope and a short life.
- Do not log secret values, even at debug level.
- Scan the repository and fixtures; a secret in history must be rotated, not only deleted.

## 8. Production connections

Tests must not point at production or a shared environment containing real customer data.

- Check connection strings, environment variables and default configuration in the test harness.
- Fail the suite when the target looks like production; do not rely on a warning.
- Prevent test-only state endpoints, seed scripts and destructive cleanup from being reachable in production.
- Use a separate sandbox account for third parties and a sandbox card for payments.
- Record the environment in the result so a reviewer can see where the test ran.

## 9. Migration off a dump

1. Inventory the tables and columns the tests actually read.
2. Classify each field; identify personal and sensitive data.
3. Replace with factories and a small versioned reference seed.
4. Generate volume separately for performance or migration tests.
5. Delete the dump from the repository and from accessible storage.
6. Rotate any credential or token that was in the dump.
7. Add a scan to prevent a new dump from being committed.
8. Record the provenance and classification of the replacement.

Do this incrementally: start with the highest-risk tables and the tests that read them, then retire the dump when no test depends on it.

## 10. Privacy evidence

For a test-data decision, record:

| Field | Content |
|---|---|
| Source | Synthesized, versioned seed, recorded fixture or approved dataset |
| Classification | Highest class present and who confirmed it |
| Technique | Synthesis, masking or pseudonymization, with limits |
| Residency and access | Where it is stored and who can read it |
| Retention | How long fixtures and artifacts are kept |
| Cleanup | How data is removed and verified |
| Residual risk | Fields that remain production-shaped or unverified |

## Sources

- NIST, *SP 800-188, De-Identifying Government Datasets* (concepts and limits; checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/188/final
- UK Information Commissioner's Office, *Anonymisation and pseudonymisation* (engineering guidance, not legal advice; checked 2026-12-07): https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/anonymisation/
- OWASP, *Secrets Management Cheat Sheet* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- OWASP, *Logging Cheat Sheet* (personal data and sensitive values in logs; checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
- IETF, *RFC 5737, IPv4 Address Blocks Reserved for Documentation*, 2010 (checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc5737.html
