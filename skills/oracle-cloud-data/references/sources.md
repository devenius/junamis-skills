# Sources

Dated register for the OCI data capability. Re-check against the tenancy's console and the installed CLI.

## Version anchors

| Item | Value | Date |
|---|---|---|
| OCI CLI (latest CHANGELOG entry) | 3.98.0 | released 2026-12-08 |
| Documentation check date | 2026-12-08 | this revision |

## Primary pages

| Topic | Page |
|---|---|
| Object Storage overview | https://docs.oracle.com/en-us/iaas/Content/Object/Concepts/objectstorageoverview.htm |
| Block Volume overview | https://docs.oracle.com/en-us/iaas/Content/Block/Concepts/overview.htm |
| Vaults and Key Management | https://docs.oracle.com/en-us/iaas/Content/KeyManagement/Concepts/keyoverview.htm |
| Autonomous AI Database Serverless | https://docs.oracle.com/en/cloud/paas/autonomous-database/serverless/index.html |
| MySQL HeatWave Service overview | https://docs.oracle.com/en-us/iaas/mysql-database/doc/overview-mysql-heatwave-service.html |
| NoSQL Database | https://docs.oracle.com/en-us/iaas/nosql-database |
| Regions and Availability Domains | https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm |
| OCI CLI CHANGELOG | https://github.com/oracle/oci-cli/blob/master/CHANGELOG.rst |

## Naming caveat

The relational autonomous service is named **Autonomous AI Database** in 2026 documentation; the task scope and many pages still say **Autonomous Database**. Treat them as the same family and confirm the exact product name in the console.

## Use notes

- Service tiers, limits and defaults change; the console is authoritative for your tenancy and region.
- Durability and consistency claims belong to the specific service page, not to OCI as a whole.
- No bucket, volume, database or key was created or deleted while writing this skill.
