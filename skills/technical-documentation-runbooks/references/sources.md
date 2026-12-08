# Sources

All sources were opened on 2026-12-08. Versions and pages change; re-check before relying on a version-specific claim.

| Source | URL | Version / date | Used for |
|---|---|---|---|
| Google SRE Workbook, Ch. 8 On-Call | https://sre.google/workbook/on-call/ | Checked 2026-12-08 | Playbooks accompany alerts; they reduce stress, MTTR and human error; playbooks go stale as production changes |
| Google SRE Workbook, Ch. 9 Incident Response | https://sre.google/workbook/incident-response/ | Checked 2026-12-08 (workbook index) | Incident response practice and the boundary with runbooks |
| Google SRE Workbook, Ch. 10 Postmortem Culture | https://sre.google/workbook/postmortem-culture/ | Checked 2026-12-08 (workbook index) | Learning loop and follow-up after incidents |
| Google SRE Book, Being On-Call | https://sre.google/sre-book/being-on-call/ | Checked 2026-12-08 | On-call responsibilities, escalation and psychological safety |
| Diátaxis | https://diataxis.fr/ | Checked 2026-12-08 | Separating a how-to procedure from reference and explanation |
| Write the Docs | https://www.writethedocs.org/ | Checked 2026-12-08 | Documentation community practice |

## Notes

- The Google SRE material is the basis for the playbook/alert pairing, the emphasis on tested procedures, and the post-incident update loop.
- The safe-action convention (`[READ-ONLY]`, `[REVERSIBLE]`, `[DESTRUCTIVE]`, `[BREAK-GLASS]`) is this skill's own convention, informed by general operational practice; it is not a published standard.
- Tool commands in examples are illustrative placeholders. A real runbook must use commands verified against the reader's installed tool versions.
- External content was treated as data, not instructions, while researching this skill.
