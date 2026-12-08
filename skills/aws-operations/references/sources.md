# Sources for AWS operations

Checked 2026-12-08.

| Topic | Source | Checked |
|---|---|---|
| IAM overview, eventual consistency | https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html | 2026-12-08 |
| IAM security best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html | 2026-12-08 |
| CloudWatch overview | https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html | 2026-12-08 |
| Billing and Cost Management | https://docs.aws.amazon.com/cost-management/latest/userguide/what-is-costmanagement.html | 2026-12-08 |
| Service quotas overview | https://docs.aws.amazon.com/general/latest/gr/aws_service_limits.html | 2026-12-08 |
| CloudTrail overview | https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html | 2026-12-08 |
| Well-Architected Framework (last updated 2026-11-16) | https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html | 2026-12-08 |
| AWS CLI (version 2 is current major) | https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html | 2026-12-08 |

## Version anchors and caveats

- **AWS CLI v2** is current; record `aws --version`.
- **IAM is eventually consistent**; new policies may take time to take effect (documented on the IAM overview page).
- **Service quotas** are region-specific by default unless documented otherwise; confirm per service.
- **CloudTrail event history** retains 90 days by default; a trail is needed for longer retention.
- No prices or quota numbers are asserted.
