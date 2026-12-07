# Security policy

## Scope

This repository distributes first-party skill documents, plans, catalog metadata, evaluations and offline validation scripts. It does not ship an installer, runtime service, database, agent definition or provider configuration.

## Reporting

Report a vulnerability through GitHub Security Advisories for `devenius/junamis-skills`:

`https://github.com/devenius/junamis-skills/security/advisories/new`

Do not open a public issue for a suspected secret, unsafe instruction, supply-chain problem or licensing violation. Include the affected path, the observed behavior and the smallest reproduction.

## External recommendations

`catalog/external-skills.yaml` contains optional links to upstream repositories. They are not bundled, installed or executed by this repository. All 24 recommendations across 15 repositories and their selector paths were checked on 2026-12-07. Repository-level license metadata is recorded where GitHub reports it; a null license means no repository-level license was detected, not that the content is unlicensed. Verify the skill folder's own license and content before using it.

The v1.2.0 `SECURITY.md` scan record is historical. It is not an approval for this release, any new external recommendation or any upstream update.

## Secrets and unsafe content

- Never commit tokens, private keys, credentials, `.env` values or production payloads.
- Skills must not instruct an agent to run destructive, privileged, production or registry-mutating commands without explicit user confirmation.
- Validation includes targeted checks for legacy runtime paths and secret-like content. A passing check is not a substitute for review.

## Supported versions

The library is maintained on `main`. Historical releases remain available at their tags; security fixes are applied to the current library, not backported to the retired runtime.
