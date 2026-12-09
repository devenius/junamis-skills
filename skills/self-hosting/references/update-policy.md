# Update policy

Load when choosing pins, cadence, notify-versus-apply, rollback or a maintenance window for self-hosted services.

## Why it matters

An update is an unplanned change to a running system. It can fix a vulnerability, break a workflow, migrate a database irreversibly, or pull a compromised image. The policy decides who accepts that risk and how it is reversed.

## Policy fields

For each service record:

- **Pin**: digest (strongest), exact version tag, minor tag (`:2`) or `latest` (weakest). Pin what is irreplaceable.
- **Source**: official registry, signed release, package repository. Prefer signed images with provenance.
- **Cadence**: security-only, weekly, monthly, or on upstream advisory.
- **Owner**: who reads the changelog and applies it.
- **Pre-check**: backup, snapshot, changelog, known migration, free disk.
- **Apply method**: manual, panel button, orchestrated.
- **Window**: when a restart is acceptable.
- **Rollback**: previous image digest and matching data snapshot, and how long they are kept.
- **Verification**: health, login, a representative transaction, logs.

## Notify versus apply

| Mode | Use when | Risk |
|---|---|---|
| Notify only | Default for important or critical services | Updates drift; someone must act |
| Apply with approval | A panel with a tested rollback | Approver must actually read the change |
| Blind auto-apply | Disposable, stateless, well-monitored services only | Silent breakage and irreversible migrations |

Default to notify-first. Automation that applies updates without a rollback path trades a patched vulnerability for an outage you cannot reverse.

## Tool staleness

Maintenance status is part of the decision. A notifier or auto-updater that has not released in years may still work, but it may miss new registry authentication, manifest formats or security fixes. Check the last release date and the issue tracker before depending on it, and disclose the staleness in the record. Prefer the update features built into the platform you already operate when they are maintained.

## Database migrations

- Read the upgrade notes for the exact jump, not just the latest release.
- Back up before migrating; some migrations cannot be rolled back.
- Do not skip major versions unless upstream documents it.
- Test the migration on a copy of the real data when it is irreversible.

## Image and supply chain

- Prefer images with a digest pin and a signature or attestation you can verify.
- `latest` gives no reproducibility: two hosts can run different code with the same compose file.
- Review what an update changes in privileges, mounts or entrypoint, not only the app version.
- Keep credentials out of update automation logs.

## Rollback

Before applying, write down: the previous image digest, the data snapshot, the command to restore, and the acceptance test. If the new version migrated the database, rollback may require the snapshot, not just the old image.

## Verification

- The record states pin, source, cadence, owner, window and rollback for each service.
- The previous image and a matching snapshot exist before the change.
- Health, login and a representative action pass after the change.
- The changelog and any migration were read.
- Any auto-apply is limited to services with a tested rollback, and staleness of the tooling is disclosed.
