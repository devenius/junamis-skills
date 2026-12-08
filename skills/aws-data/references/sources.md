# Sources for AWS data

Checked 2026-12-08.

| Topic | Source | Checked |
|---|---|---|
| Amazon S3 overview, consistency, storage classes | https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html | 2026-12-08 |
| Amazon RDS overview, Multi-AZ, VPC | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html | 2026-12-08 |
| Amazon Aurora overview | https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/CHAP_AuroraOverview.html | 2026-12-08 |
| Amazon DynamoDB overview, global tables, backups | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html | 2026-12-08 |
| Amazon ElastiCache overview | https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/WhatIs.html | 2026-12-08 |
| AWS Backup overview | https://docs.aws.amazon.com/aws-backup/latest/devguide/whatisbackup.html | 2026-12-08 |
| AWS CLI (version 2 is current major) | https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html | 2026-12-08 |

## Version anchors and caveats

- **AWS CLI v2** is current; record `aws --version` rather than a patch number.
- **Engine versions** (RDS/Aurora/ElastiCache) change and are region-dependent; confirm the supported version in the account.
- **DynamoDB PITR window** is documented as up to 35 days at this check; confirm on the official page.
- **Aurora maximum volume size** is documented as 256 TiB at this check; confirm before relying on it.
- No prices or quotas are asserted.
