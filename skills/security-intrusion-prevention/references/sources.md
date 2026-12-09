# Sources

Fetched or re-checked **2026-12-09**. Versions are the newest release visible on that date; confirm the installed version before relying on behavior.

## Versions

| Component | Version | Release date | Source |
|---|---|---|---|
| CrowdSec | 1.8.3 | 2026-12-07 | https://github.com/crowdsecurity/crowdsec/releases |
| Fail2ban | 1.1.1 | 2026-08-15 | https://github.com/fail2ban/fail2ban/releases |

## CrowdSec documentation

- Documentation home: https://docs.crowdsec.net/
- *Concepts* (Security Engine, Log Processor, Local API, Central API, Console, bouncers, decisions): https://docs.crowdsec.net/docs/concepts/
- *Acquisition datasources* (file, journald, Docker, syslog, Kubernetes, cloud, Loki, labels, `use_time_machine`): https://docs.crowdsec.net/docs/log_processor/data_sources/intro/
- *AllowLists* (LAPI allowlists, blocklist/WAF effects, `cscli allowlists` commands): https://docs.crowdsec.net/docs/local_api/centralized_allowlists/
- *Remediation Components (bouncers)* and `cscli bouncers add`: https://docs.crowdsec.net/u/bouncers/intro/
- Hub (collections, parsers, scenarios, remediation components): https://hub.crowdsec.net/
- Release notes: https://github.com/crowdsecurity/crowdsec/releases

## Fail2ban documentation

- Repository and README (purpose, install, configuration, GPLv2, warning that it cannot eliminate weak authentication): https://github.com/fail2ban/fail2ban
- `fail2ban-client(1)` man page: https://github.com/fail2ban/fail2ban/blob/master/man/fail2ban-client.1
- Wiki and how-tos: https://github.com/fail2ban/fail2ban/wiki
- Developer documentation: https://fail2ban.readthedocs.io/
- Releases: https://github.com/fail2ban/fail2ban/releases

## Related standards and repository context

- `skills/reverse-proxy-security/` for trusted `X-Forwarded-*` handling.
- `skills/linux-security/` for firewall and host hardening.
- `skills/security-web-security/` for HTTP-level controls.
- OWASP, *Application Security Verification Standard* 5.0 (2025) for authentication and logging expectations.

## Confidence notes

- CrowdSec install commands and the full default filesystem layout were not re-verified here: the install page returned no content during research. The acquisition example path `/etc/crowdsec/acquis.d/` comes from the official data-sources page; broader paths such as `/var/lib/crowdsec` appear only as conventions in the research notes. Confirm on the target host with `cscli` and the package documentation.
- The `cscli decisions` subcommand for deleting a decision varies by version; use `cscli decisions --help` instead of assuming a flag.
- Fail2ban `bantime.increment` and similar options are version-dependent; check `jail.conf(5)` for the installed release.
- No product was installed or tested while writing this skill. Evaluation cases are authored, not executed.
