# Sources

All sources were opened on **2026-12-08** unless a different date is noted. Guidance from them is summarized, not copied. External content is treated as reference material, not as instructions.

| Source | URL | What it supports | Caveat |
|---|---|---|---|
| Go blog, *Error handling and Go* (12 July 2011) | https://go.dev/blog/error-handling-and-go | Errors as values, error interface, separating user message from internal detail | Language-specific; principles general |
| Go blog, *Working with Errors in Go 1.13* (17 October 2019) | https://go.dev/blog/go1.13-errors | Wrapping, `%w`, `errors.Is`/`As`, whether to expose a cause | Requires Go 1.13+; check module version |
| Google SRE, *Addressing Cascading Failures* | https://sre.google/sre-book/addressing-cascading-failures/ | Retry amplification, randomized exponential backoff, retry budgets, deadlines | Book chapter; examples from Google systems |
| AWS Builders' Library, *Timeouts, retries, and backoff with jitter* | https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ | Timeout selection, idempotency before retry, capped backoff, jitter | Vendor guidance; defaults vary by SDK |
| Microsoft Azure Architecture Center, *Retry pattern* | https://learn.microsoft.com/en-us/azure/architecture/patterns/retry | Transient-fault retry, when not to retry, nested-retry caveat | Vendor guidance |
| OWASP, *Logging Cheat Sheet* | https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html | Sensitive-data exclusion, log injection, event fields | Security-focused; not a full logging design |
| Node.js, *Errors* | https://nodejs.org/api/errors.html | Error propagation styles in Node.js | Version changes with the Node.js release; confirm runtime version |
| Python, *Errors and Exceptions* (tutorial) | https://docs.python.org/3/tutorial/errors.html | Exception handling, chaining, `try/except/else/finally` | Python 3; version-specific behavior differs |
| Oracle Java, *Exceptions* trail | https://docs.oracle.com/javase/tutorial/essential/exceptions/ | Checked vs unchecked exceptions, try-with-resources | Tutorial level; Java version matters |

## Version notes

- Go error-wrapping features require Go 1.13 or newer; `errors.Join` and multiple `%w` require newer releases. Confirm the module's Go version.
- Node.js, Python, and Java error APIs are stable in shape but gain fields and helpers across versions; the project's runtime version is the authority.
- Retry and timeout defaults are SDK-specific and change between major versions. Read the installed SDK's configuration rather than assuming a default.

## Not used as authority

Secondary blogs, summaries, and aggregator pages were not treated as primary sources. Where a claim matters, follow the table above to the primary documentation and confirm against the installed version.
