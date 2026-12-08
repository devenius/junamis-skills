# Failure modes

Incident-style symptoms for model-powered features with authority. Each entry: how it shows up, how to detect it, containment, and the durable fix.

## Injected instruction changed the goal

- **Symptom:** after reading a document, email, or tool result, the agent calls a tool or produces output unrelated to the user's request.
- **Detect:** correlate tool calls with the preceding context; diff the plan before and after ingestion; look for instruction-like text in retrieved chunks.
- **Contain:** stop the session, revoke the tool credential if a call succeeded, quarantine the source document.
- **Fix:** keep untrusted content out of the instruction channel, restrict tools, add approval, add the payload as a regression case.

## Unauthorized tool call

- **Symptom:** a write or send happened without the expected approval or tenant scope.
- **Detect:** audit log shows tool, args, principal, approval ID; compare against policy.
- **Contain:** revoke credentials, roll back the effect if possible, notify the data owner.
- **Fix:** enforce approval in the execution layer, scope the credential, add the test.

## Exfiltration

- **Symptom:** an outbound request, email, or rendered image carries sensitive data.
- **Detect:** egress logs, canary match, domain allow-list violations, unusual tool sequences.
- **Contain:** block the destination, rotate any leaked secret, notify per policy.
- **Fix:** egress allow-list, strip remote images, minimize context, separate send from read, approve sends.

## Stored XSS from model output

- **Symptom:** model text with markup runs in a browser and can act as the user.
- **Detect:** DOM inspection, CSP reports, payload tests.
- **Contain:** disable the sink, invalidate sessions if a payload ran.
- **Fix:** encode, sanitize with a maintained library, add CSP, remove raw-HTML sinks.

## SQL injection or destructive query

- **Symptom:** generated SQL reaches the database and reads or drops data.
- **Detect:** query logs, unexpected tables, errors.
- **Contain:** revoke the role, restore from backup, audit access.
- **Fix:** parameterized queries, read-only scoped role, no DDL from model text.

## Code execution

- **Symptom:** model-generated code runs on the host.
- **Detect:** process telemetry, unexpected files, network calls.
- **Contain:** kill the process, isolate the host, rotate credentials.
- **Fix:** remove execution, sandbox without network or secrets, allow-list.

## PII or secret in logs

- **Symptom:** prompt, completion, or tool args with sensitive values in a log store.
- **Detect:** scan for canaries and patterns; review SDK debug logging.
- **Contain:** restrict access, purge, rotate exposed secrets.
- **Fix:** redact at emit, disable verbose logging, set retention.

## Approval bypass or replay

- **Symptom:** a high-impact action executed without a valid, specific approval, or an old approval was reused.
- **Detect:** approval record missing, mismatched digest, expired, or reused.
- **Contain:** halt the action path, review effects, notify.
- **Fix:** bind approval to the action digest, expire it, enforce it inside the tool, audit.

## Memory poisoning

- **Symptom:** a later session repeats a false fact or behaves as if instructed earlier.
- **Detect:** memory write log with source; query provenance.
- **Contain:** roll back the memory entry, expire it, quarantine the source.
- **Fix:** validate writes, attribute source, expire, allow rollback.

## Runaway agent

- **Symptom:** steps, tokens, or cost grow without progress.
- **Detect:** per-session counters, repeated identical calls, budget alert.
- **Contain:** kill switch, cancel the task, block the tool.
- **Fix:** caps, loop detection, backoff, clearer stop conditions.

## Conflicting instructions

- **Symptom:** the model alternates between behaviors or follows the last instruction blindly.
- **Detect:** the assembled prompt shows duplicated or contradictory instructions.
- **Fix:** one instruction source, precedence documented, untrusted text clearly separated.

## Reporting

Always report what was tested, what was observed, and what remains unverified. "The model refused" is an observation, not a control. When a case could not run, mark it blocked and say what was missing.
