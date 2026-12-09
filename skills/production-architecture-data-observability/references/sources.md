# Sources

All URLs were opened on 2026-12-09. Versions and revision dates are those published at that time; documentation changes without notice. No database, observability stack, backup or failover was run while authoring this skill.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| PostgreSQL, *High Availability, Load Balancing, and Replication* | PostgreSQL 19 documentation; 19 released 2026-11-19; opened 2026-12-09 | https://www.postgresql.org/docs/current/high-availability.html | Primary/standby, synchronous vs asynchronous replication, RPO and failover framing |
| PostgreSQL, *Backup and Restore* | PostgreSQL 19 documentation; opened 2026-12-09 | https://www.postgresql.org/docs/current/backup.html | SQL dump, filesystem backup and PITR alternatives |
| PostgreSQL, *The pg_hba.conf File* | PostgreSQL 19 documentation; opened 2026-12-09 | https://www.postgresql.org/docs/current/auth-pg-hba-conf.html | Host-based authentication, TLS-only rules, least-privilege connection policy |
| PostgreSQL, *Secure TCP/IP Connections with SSL* | PostgreSQL 19 documentation; opened 2026-12-09 | https://www.postgresql.org/docs/current/ssl-tcp.html | Server/client certificates, key permissions, client certificate verification |
| pgBackRest | 2.60.1, released 2026-11-16; opened 2026-12-09 | https://pgbackrest.org/ | Parallel backup/restore, repositories, encryption, retention, checksums, immutable-object protection |
| Prometheus, *Overview* | Current documentation; opened 2026-12-09 | https://prometheus.io/docs/introduction/overview/ | Collection/storage/query roles, pull model, Alertmanager, component separation |
| Grafana, *Grafana OSS and Enterprise* | Current documentation; opened 2026-12-09 | https://grafana.com/docs/grafana/latest/ | Dashboards, data sources, alerting, provisioning as code |
| OpenTelemetry, *Collector* | Current documentation; opened 2026-12-09 | https://opentelemetry.io/docs/collector/ | Vendor-neutral receive/process/export, collector deployment and security guidance |
| Redis, *Persistence* | Current documentation; opened 2026-12-09 | https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/ | RDB vs AOF durability, backup copies, disaster-recovery guidance |
| NIST, SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems* | May 2010, updated 2010-11-11; opened 2026-12-09 | https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final | Business impact analysis, contingency planning, recovery objectives and plan testing |

## Version caveats

- PostgreSQL documentation is versioned; the `current` pages were PostgreSQL 19 on the check date, and `pg_hba.conf`, SSL, replication and backup behaviour differ across supported releases. Read the installed major version's pages.
- pgBackRest features and repository formats depend on the installed release; the project documentation for that release is authoritative.
- Prometheus, Grafana and OpenTelemetry Collector components are versioned separately, and collector component stability is mixed. Discover installed versions before claiming compatibility.
- Redis persistence behaviour and backup commands differ by release; confirm against the installed server's documentation.
- NIST SP 800-34 is guidance for US federal information systems; adapt it to the project's regulatory context rather than treating it as universal compliance.

## What was not verified

- No restore, failover, cardinality test or cost measurement was executed for this skill; the procedures are method, not evidence for any particular system.
- Managed database, observability and object-storage provider behaviour was not tested; the provider's own documentation governs limits and defaults.
- Engine-specific backup and replication mechanics are deferred to `database-reliability` and the engine skills and were not re-derived here.
