# Sources for the AWS family

Checked 2026-12-08. AWS changes continuously; these are the pages that were actually opened for this revision, not an exhaustive bibliography.

| Topic | Source | Checked |
|---|---|---|
| Regions and Availability Zones | https://docs.aws.amazon.com/whitepapers/latest/aws-overview/global-infrastructure.html | 2026-12-08 |
| Shared responsibility | https://aws.amazon.com/compliance/shared-responsibility-model/ | 2026-12-08 |
| Organizations, OUs, SCPs, RCPs | https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html | 2026-12-08 |
| IAM overview | https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html | 2026-12-08 |
| IAM security best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html | 2026-12-08 |
| AWS CLI (version 2 is current major) | https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html | 2026-12-08 |
| Well-Architected Framework (last updated 2026-11-16) | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html | 2026-12-08 |
| Service quotas overview | https://docs.aws.amazon.com/general/latest/gr/aws_service_limits.html | 2026-12-08 |
| CloudTrail overview | https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html | 2026-12-08 |

## Version anchors and caveats

- **AWS CLI.** Version 2 is the current major version and is distributed as an official bundled installer; versions 1 and 2 share the `aws` command name. Patch releases ship frequently (the v2 changelog on GitHub is authoritative for the latest), so record `aws --version` instead of asserting a patch number.
- **No global service version.** AWS services are versioned individually by API; there is no single AWS "version". Prefer the service's own API and console documentation for the region in use.
- **Preview versus GA.** Some services and features are preview; the official page marks them. Do not present preview behavior as generally available.
- **Quotas, prices and regions.** Not asserted here. Confirm in the account console or the official service page.
