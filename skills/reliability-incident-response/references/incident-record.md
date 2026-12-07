# Incident record

Use this reference while writing the incident file and the closing record. The file is written during the incident, not reconstructed afterwards, and it is the artifact the review depends on.

## 1. Location and naming

Default: `docs/incidents/<YYYY-MM-DD>-<slug>.md`, using the incident start date and a short lowercase slug (`2026-12-07-checkout-pool-exhaustion.md`).

Follow an existing project convention if one exists. Do not put the record in a public repository, ticket comment or chat log if it may contain customer data; use the project's restricted location and say where it is.

## 2. Template

```markdown
# <Short descriptive title>

Status: open | mitigated | resolved
Severity: SEV<n> (<scale used>)
Started: <time and timezone>   Detected: <time>   Mitigated: <time or pending>   Resolved: <time or pending>
Owner: <incident lead>   Responders: <roles>

## Impact
Who was affected, which journey, what proportion, and the user-visible effect.
State what still does not work.

## Timeline
- <time>: <event> (source: <log/dashboard/deploy record>)

## Evidence
- `<quoted line or value>` — <source>, <time>

## Hypotheses
1. <cause> — for: <...>; against: <...>; status: confirmed | leading | rejected
2. ...
3. ...

## Mitigation
- <time>: <action>, approved by <role>, observed effect: <...>

## Communication
- <time>: <channel>, summary sent

## Follow-up actions
- [ ] <action> — owner: <name/role>, due: <date>
```

Add sections when the incident warrants them: data impact, customer commitments, regulatory notification, cost.

## 3. Field discipline

- **Status** uses the defined vocabulary; `mitigated` is not `resolved`.
- **Times** are absolute with a timezone, never "about an hour ago".
- **Impact** is written in user terms, not component names. "Checkout fails for EU customers" beats "payment-worker degraded".
- **Evidence** quotes the minimum that proves the point. Link to the query or dashboard when possible.
- **Hypotheses** are capped at three and each carries for, against and status.
- **Mitigation** records the approver, because the approval is part of the evidence.
- **Actions** always carry an owner and a date; `unowned` is a finding, not an omission.

## 4. Redaction checklist

Before saving, sharing or attaching the record:

- [ ] No passwords, API keys, tokens, session identifiers or connection strings.
- [ ] No full customer records, email addresses, phone numbers, addresses or payment data.
- [ ] No internal hostnames, IPs or topology beyond what the audience needs.
- [ ] Personal names limited to responders and accountable owners.
- [ ] Screenshots checked for hidden identifiers, tabs and notification popups.
- [ ] Redactions marked `[redacted]` so a reader knows information was removed.

If a secret was exposed, rotate it first; editing the document does not un-expose it.

## 5. Communication updates

Internal update:

```
[SEV<n>] <service>: <impact in one line>
Status: investigating | identified | mitigating | monitoring
Action: <what is happening now>
Next update: <time>
```

External or customer-facing update:

```
We are aware of an issue affecting <journey> since <time>.
<What customers experience and any workaround.>
We are working on it and will update by <time>.
```

Rules:

- Do not state a cause externally before it is confirmed internally.
- Do not promise a resolution time; promise an update time you can keep.
- Keep one canonical update; link to it rather than restating it in several channels.
- Correct a previous update explicitly if it was wrong.

## 6. Closing the record

Before status becomes `resolved`:

1. Re-read the impact and confirm it is no longer true, or state what remains.
2. Confirm the timeline covers start, detection, first mitigation and recovery.
3. Confirm every hypothesis is `confirmed`, `leading` or `rejected`, with the reason.
4. Confirm follow-up actions have owners and dates.
5. Confirm redaction was performed.
6. Link the postmortem or review document if one exists.

## 7. Review input

The review (blameless postmortem) asks:

- What happened, in the record's timeline?
- What made detection slow or fast?
- What made mitigation easy or hard?
- Which action would have prevented, detected or shortened it?
- What is the residual risk, and who accepted it?

Do not assign individual blame. Ask what made the action seem reasonable at the time, and fix the system condition that allowed it.

## 8. Anti-patterns

| Anti-pattern | Problem | Fix |
|---|---|---|
| Record written after the fact from memory | Invented ordering and missing evidence | Write during the incident; update at each milestone |
| Everything marked root cause | Unconfirmed claims become policy | Use leading/confirmed status with evidence |
| Impact described by component | Readers cannot judge severity | Describe the user journey |
| Actions without owners | Nothing changes | Owner, date, tracked ticket |
| Secrets in the timeline | Permanent exposure | Redact before save; rotate if exposed |
| One enormous update | Readers miss the current state | Short, structured, fixed cadence |
