# Runbook failure modes

## When to load this reference

Load when a runbook is stale, untestable, unsafe, or when a drill or incident exposed a gap.

## Stale commands

**Symptom:** a flag no longer exists, a host is gone, or output looks nothing like the page.

**Cause:** tooling or topology changed and nobody updated the runbook.

**Recovery:** re-run in the current environment, correct the command and output, record the tool version and date, and add a review trigger tied to releases. Do not guess the new flag.

## Undocumented access

**Symptom:** the reader cannot even start; a role or approval is missing.

**Cause:** the author had standing access and never wrote down how to obtain it.

**Recovery:** list every role, approval and network path; add a setup section; name a fallback contact. If access cannot be obtained during an incident, that is an escalation, not a workaround with shared credentials.

## No rollback

**Symptom:** a restore or migration runs and there is no way back.

**Recovery:** stop before the step. Add a tested rollback or mark the step irreversible and require explicit approval. Capture the pre-state first.

## Diagnosis mixed with mutation

**Symptom:** a "check" restarts a service or deletes a file.

**Recovery:** split into a read-only check, a decision, then an action. Label each. An on-call engineer must be able to gather evidence without changing the system.

## Missing or fake expected output

**Symptom:** the reader cannot tell success from a different failure.

**Recovery:** paste real output and exit status, and add a short "if it differs" note per step.

## Decision tree dead ends

**Symptom:** no branch matches and no default exists, so the reader improvises.

**Recovery:** add explicit branches for the known signals and a default that escalates. Test the tree on a past incident.

## Dead escalation path

**Symptom:** the named person or alias does not answer.

**Recovery:** use a rotation and a monitored channel, verify by paging, and list dependency owners. Include what to put in the page.

## Duplicated incident command

**Symptom:** the runbook tries to assign incident roles and manage communication, and drifts from the real process.

**Recovery:** keep the technical procedure here and link to the incident-response skill or process for command, roles and comms.

## Secrets in the page

**Symptom:** a token, password or key appears in a command or sample output.

**Recovery:** remove it, reference the secret store, report exposure and rotate. Treat history cleanup as a separate approved action.

## Untested runbook presented as tested

**Symptom:** "verified" with no drill record.

**Recovery:** downgrade the claim, mark untested, state the risk, and schedule a drill. A tabletop walk-through is the minimum when the environment is unavailable.

## Runbook grows into a design document

**Symptom:** long architecture explanation buries the steps.

**Recovery:** move context to an explanation page and keep the runbook short, with links. Preserve only what the reader needs under pressure.

## Reporting blocked work

If the environment, access or approval is unavailable, report: the procedure, the step reached, the exact error, what is untested, the risk, and who can unblock it. Do not fill the gap with plausible commands.
