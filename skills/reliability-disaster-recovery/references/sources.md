# Sources

All URLs were opened on 2026-12-08 unless noted. Versions and revision dates are the ones published at that time; documentation changes without notice.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Google SRE, *The Site Reliability Workbook* | 2018 edition; TOC opened 2026-12-08 | https://sre.google/workbook/table-of-contents/ | Incident response, postmortem culture, overload recovery, RTO-phase reasoning |
| AWS, *Reliability Pillar — Well-Architected Framework* | Living document; opened 2026-12-08 | https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/ | Failure domains, DR strategies, backup and recovery, testing |
| NIST, SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems* | May 2010, updated 2010-11-11; opened 2026-12-08 | https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final | Business impact analysis, contingency planning process, plan testing and exercises |
| AWS, *Fault Injection Service User Guide* | Service documentation; opened 2026-12-08 | https://docs.aws.amazon.com/fis/latest/userguide/what-is.html | Experiment templates, targets, stop conditions and safety controls |
| restic documentation | 0.20.0 (released 2026-11-19); opened 2026-12-09 | https://restic.readthedocs.io/en/stable/ | Repository check, restore and key custody example |
| BorgBackup documentation | 1.4.5 (released 2026-07-18); opened 2026-12-09 | https://borgbackup.readthedocs.io/en/stable/ | Repository check, extract and key export example |
| Rclone documentation | 1.76.0 (released 2026-11-06); opened 2026-12-09 | https://rclone.org/docs/ | Check, cryptcheck and copy example |

## Version caveats

- Cloud backup, replication, DNS and database promotion behaviour is platform- and version-specific. The sources above describe method; the installed platform's documentation is authoritative for limits and commands.
- RPO/RTO are business decisions per service. No source supplies a default number, and this skill does not invent one.
- AWS FIS is a managed service with no installable version; its actions and quotas change over time. Check the installed CLI/API reference and current action list before relying on a specific action.
- Backup-tool versions in the table are the newest releases seen on 2026-12-09. Repository format, check flags and restore options differ by installed version; the tool's own documentation for that version is authoritative.
- NIST SP 800-34 is guidance for US federal information systems; adapt it to the project's regulatory context rather than treating it as a universal compliance claim.

## What was not verified

- No restore, failover or game day was executed while writing this skill. The procedures are method, not evidence for any particular system.
- Database-specific restore mechanics are deferred to `database-reliability` and were not researched here.
