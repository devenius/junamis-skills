# Sources and version notes

## When to load this reference

Load when you need to anchor a claim, check a version, or record what was actually reviewed. Version-dependent claims belong here; do not quote a default without confirming it for the installed release.

## Method sources

| Source | Supports | Edition / date | URL |
|---|---|---|---|
| Google SRE Book | Risk, SLOs, change management, postmortems | 2016 | https://sre.google/sre-book/table-of-contents/ |
| Google SRE Workbook | Implementing SLOs, canarying, on-call | 2018 | https://sre.google/workbook/table-of-contents/ |
| Michael Nygard, *Documenting Architecture Decisions* | ADR form and rationale | 2011 | https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions |
| The Twelve-Factor App | Config, backing services, dev/prod parity | 2011, living | https://12factor.net/ |
| AWS Well-Architected Framework | Operational excellence, security, reliability, performance, cost | Living | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html |
| NIST SP 800-207, Zero Trust Architecture | Trust boundaries, per-request verification | August 2020 | https://csrc.nist.gov/pubs/sp/800/207/final |
| OWASP ASVS 5.0.0 | Architecture and configuration verification | 2025 | https://asvs.owasp.org/ |
| The C4 model | Context, container and component views | Living | https://c4model.com/ |

Living documents change. Re-open them before quoting a specific requirement number.

## Version anchors for the family

Checked 2026-12-09 by web search against the vendor release pages. Treat these as discovery targets, not as the version installed in any project.

| Product | Latest known at check | Source URL |
|---|---|---|
| Docker Engine | 29.10.1 (2026-11-24) | https://docs.docker.com/engine/release-notes/29/ |
| Docker Compose | 5.8.1 (2026-11-27) | https://github.com/docker/compose/releases |
| nginx | stable 1.30.8, mainline 1.31.10 (2026-11-23) | https://nginx.org/2026.html |
| Caddy | 2.11.9 (2026-11-05) | https://github.com/caddyserver/caddy/releases |
| Traefik Proxy | 3.8.1 (2026-12-04) | https://github.com/traefik/traefik/releases |
| PostgreSQL | 19.0 (2026-11-19) | https://www.postgresql.org/about/news/postgresql-19-released-3449/ |
| Redis | 8.12.2 (2026-12-08) | https://github.com/redis/redis/releases |

Always run the product's own version command before relying on a directive or default. A vendor page describes the current release, not the one installed.

## Citation guidance

- For a method, cite the source, edition and section, then say how it was applied here.
- For a version, cite the vendor page, the version and the date checked. Do not describe a search snippet as documentation.
- For a security control, cite ASVS or NIST and the requirement, then say how it was verified in this deployment.
- For internal evidence, give host, path, request, response and time. Redact credentials, tokens and personal data.

Never cite a source you did not open. A blog summary is not the product documentation.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-09 | Docker Engine, Compose, nginx, Caddy, Traefik, PostgreSQL, Redis release pages | Version anchors recorded in the table above. |
| 2026-12-09 | Method sources | Editions recorded; living pages should be re-opened before quoting. |

This records what was checked, not that every page was read in full. Re-verify before quoting in a deliverable.
