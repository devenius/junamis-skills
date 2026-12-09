# Incident triage

## When to load this reference

Load when a WordPress compromise is suspected or confirmed: malware notice, unknown administrator, injected spam or redirect, unexpected file changes, a hacked-site warning, or an unexplained login. It follows the contain-identify-eradicate-recover-lessons sequence and stays WordPress-specific.

## Ground rules

- Preserve evidence before cleaning. Cleaning first destroys the answer to "how".
- Do not claim the site is clean without checking files, users, database and scheduled tasks against clean sources.
- Assume the attacker has more than one foothold until proven otherwise.
- Coordinate who can take the site offline and who communicates with the owner; this is not a solo decision on a production site.
- If the wider network or company is affected, escalate to `reliability-incident-response`.

## 1. Confirm and contain

- Capture the time, who noticed it, and the first evidence (screenshot, URL, file path, log line).
- Snapshot the filesystem and database, or at least preserve logs and a copy of suspicious files, before changes. Keep the copy off the host if possible.
- Put the site in maintenance mode or take it offline if active exploitation is likely; agree with the owner first.
- From a known-clean machine (not the suspect site), change hosting, database, FTP/SSH and WordPress admin passwords.
- Revoke sessions and application passwords. Rotating the salts in `wp-config.php` invalidates existing cookies.
- Do not reuse the compromised credentials anywhere else.

## 2. Identify

Collect evidence across all the usual persistence points.

**Files**

- Core integrity: `wp core verify-checksums`.
- Plugin integrity for wordpress.org-hosted plugins: `wp plugin verify-checksums <plugin>`.
- Compare themes and custom plugins against a clean copy or version control.
- Look for recent modification times, unexpected files in `uploads/`, PHP in uploads, encoded or obfuscated code, unknown `.htaccess` rules, and modified `index.php`.
- Check mu-plugins and drop-ins: `object-cache.php`, `advanced-cache.php`, `db.php`, `sunrise.php`.

**Users**

- `wp user list`; look for unknown administrators, changed emails, new application passwords, altered roles.
- Check `wp_usermeta` for `wp_capabilities`, `session_tokens` and `wp_user_level`.

**Scheduled tasks and options**

- `wp cron event list` for unknown events.
- `wp option list --search=...` for injected options; autoloaded options are a common hiding place.
- Check `wp_options` for altered `siteurl`/`home`, injected scripts, `active_plugins` changes.

**Database**

- Posts, comments and meta containing scripts, iframes or spam.
- Unexpected tables or stored procedure-like payloads.

**Logs**

- Web, PHP, auth and WAF logs for POSTs to `admin-ajax.php`, `xmlrpc.php`, plugin entry points, and uploads of PHP.
- Correlate the earliest suspicious timestamp; the compromise may predate the symptom.

**Host**

- New cron jobs, SSH keys, system users, services, modified web server config, mail queue abuse.

## 3. Eradicate

- Replace core, themes and plugins with clean copies from official sources; do not "repair" by deleting the obvious line.
- Remove unused and abandoned components.
- Delete unknown users; reset every remaining password; reissue 2FA.
- Rotate database credentials and update `wp-config.php`.
- Rotate salts/keys; this logs everyone out.
- Remove malicious cron events and options.
- If custom code was modified, restore from version control, review the diff, and fix the vulnerability that allowed entry.
- If you cannot establish a clean baseline, rebuild from a trusted backup or a fresh install and migrate content deliberately.

## 4. Recover

- Restore service and monitor closely.
- Re-scan with integrity checks and a reputable malware scanner; a clean scanner result is evidence, not proof.
- Confirm no new files or users appear over the following days.
- Verify backups are from before the compromise; restoring an infected backup restarts the incident.

## 5. Lessons

- Patch the entry point: outdated plugin, weak admin password, stolen credential, vulnerable custom code, or host issue.
- Add 2FA, least privilege, auto-updates, file integrity monitoring and off-box logs.
- Decide whether data was accessed or exfiltrated; if personal data may be involved, hand the technical facts to the privacy/legal owner.
- Update the runbook with what actually worked.

## Evidence checklist

| Area | Checked | Result | Not checked |
|---|---|---|---|
| Core checksums | | | |
| Plugins/themes | | | |
| Uploads and mu-plugins | | | |
| Users and sessions | | | |
| Cron and options | | | |
| Database content | | | |
| Logs | | | |
| Host-level persistence | | | |

## Reporting

State the suspected entry point and confidence, what was checked and how, what was cleaned, what was rotated, what remained uncertain, and what monitoring is in place. Never report "fully clean" without the evidence behind it.
