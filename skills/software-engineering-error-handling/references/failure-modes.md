# Failure modes: symptoms, diagnosis, and recovery

Load this when reviewing a suspicious handler or diagnosing a failure that behaves oddly.

## Symptom -> likely cause -> fix

| Symptom | Likely cause | Diagnose | Fix |
|---|---|---|---|
| Errors vanish, no log, no return | Swallowed in an empty catch or ignored result | Search for empty handlers and discarded returns | Return, rethrow, or log with a reason |
| Stack trace starts mid-way | Error recreated without the cause | Look for `errors.New(err.Error())`, `new RuntimeException(msg)`, `raise X(msg)` | Preserve the cause |
| Duplicate side effects | Retry of a non-idempotent operation | Trace shows repeated attempts, two orders or charges | Add idempotency key; reconcile duplicates |
| Retry storm during outage | Unbounded or synchronized retries | Traffic spikes with the dependency's errors | Cap attempts, add jitter and a budget, shed load |
| Retries multiply | Retry at client, SDK, proxy, and DB | Count attempts per layer for one request | Retry at one layer; fail fast below |
| Timeout hangs forever | No timeout on a remote call | One request with no deadline | Add connect and request timeouts; propagate deadline |
| User sees internal detail | Raw error returned to the edge | Inspect the response body | Map to a stable message; log detail separately |
| Secret in logs | Logged request, header, or error text | Grep the log output for known fields | Rotate the secret; fix redaction at the source |
| `catch (Exception)` hides bugs | Broad handler around everything | Read the try block's full range | Narrow to expected types; let bugs propagate |
| Fallback returns wrong data | Silent degradation | Check what the fallback serves | Label it, restrict it, or fail instead |
| Handler runs twice | Error handled at several layers | Follow the call path | Own the decision at one layer |
| Partial write on failure | No transaction or compensation | Inspect state after an injected failure | Make it atomic, or document and compensate |
| Deadlock or leak on error | Resource not released on failure path | Inject an error and watch handles or locks | Use automatic cleanup; test the failure path |

## Diagnostic sequence

1. **Reproduce** the failure with a fake dependency or an injected fault, not only a real outage.
2. **Read the whole path**: who creates the error, who wraps it, who catches it, who logs it.
3. **Print the class and the cause chain**, not just the message.
4. **Check the state after failure**: was anything written, sent, or charged?
5. **Count attempts** across layers with a request ID.
6. **Confirm the log line** would let you debug it without the reproducer.

## When you cannot verify

If the environment lacks the dependency, credentials, or data to exercise a failure path:

- Mark the check **not run** and say why.
- Do not substitute a weaker check and call it equivalent.
- Report `blocked` with the exact missing piece and the smallest action that would unblock it.

## Recovery after a bad change

- Stop the remaining steps and preserve logs and artifacts.
- If state was corrupted, prefer rolling forward or restoring from a known-good snapshot over ad-hoc edits.
- Rotate any secret that may have leaked before cleaning up the text.
- Record the incident as a finding with impact, evidence, and the fix applied.
