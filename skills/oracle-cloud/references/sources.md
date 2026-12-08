# Sources

A dated register of the primary OCI pages used to build this family. It is a re-check list, not a substitute for the tenancy's own console and documentation.

## When to load this reference

Load when you need the authoritative page for an OCI scope, policy, shape, storage, database, budget or monitoring claim; when a statement in the skill conflicts with current documentation; or when recording provenance for a review.

## How to use this register

- Prefer the Console and the CLI output for the *specific tenancy and region*; the public docs describe the service, not your subscription.
- Read the service's own page for limits, defaults and feature availability. Do not assume a shape, quota or price from memory.
- Record the page title, URL and access date.
- Treat a successful read-only list as evidence about one compartment and region, not proof of global state.
- If a page is unavailable, mark the dependent claim unverified; do not substitute a blog.

## Version anchors

| Item | Value | Date |
|---|---|---|
| OCI CLI (latest CHANGELOG entry) | 3.98.0 | released 2026-12-08 |
| OCI CLI command reference | 3.97.0 | opened 2026-12-08 |
| Documentation check date | 2026-12-08 | this revision |

Confirm the installed CLI with `oci --version`. The command reference and the installed binary can differ.

## Core pages

| Topic | Page |
|---|---|
| Regions and Availability Domains | https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm |
| Managing Compartments | https://docs.oracle.com/en-us/iaas/Content/Identity/Tasks/managingcompartments.htm |
| How Policies Work | https://docs.oracle.com/en-us/iaas/Content/Identity/Concepts/policies.htm |
| Networking Overview | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm |
| Compute Shapes | https://docs.oracle.com/en-us/iaas/Content/Compute/References/computeshapes.htm |
| Security Lists | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/securitylists.htm |
| Network Security Groups | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/networksecuritygroups.htm |
| Object Storage overview | https://docs.oracle.com/en-us/iaas/Content/Object/Concepts/objectstorageoverview.htm |
| Block Volume overview | https://docs.oracle.com/en-us/iaas/Content/Block/Concepts/overview.htm |
| Vaults and Key Management | https://docs.oracle.com/en-us/iaas/Content/KeyManagement/Concepts/keyoverview.htm |
| Budgets | https://docs.oracle.com/en-us/iaas/Content/Billing/Concepts/budgetsoverview.htm |
| Compartment Quotas | https://docs.oracle.com/en-us/iaas/Content/Quotas/Concepts/resourcequotas.htm |
| Kubernetes Engine (OKE) | https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengoverview.htm |
| Functions | https://docs.oracle.com/en-us/iaas/Content/Functions/Concepts/functionsoverview.htm |
| MySQL HeatWave Service | https://docs.oracle.com/en-us/iaas/mysql-database/doc/overview-mysql-heatwave-service.html |
| NoSQL Database | https://docs.oracle.com/en-us/iaas/nosql-database |
| Autonomous AI Database Serverless | https://docs.oracle.com/en/cloud/paas/autonomous-database/serverless/index.html |
| Monitoring | https://docs.oracle.com/en-us/iaas/Content/Monitoring/home.htm |
| Logging | https://docs.oracle.com/en-us/iaas/Content/Logging/home.htm |
| OCI CLI CHANGELOG | https://github.com/oracle/oci-cli/blob/master/CHANGELOG.rst |
| OCI CLI command reference | https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/oci.html |

## Naming caveat

In 2026 documentation Oracle refers to the relational autonomous service as **Autonomous AI Database** (historically Autonomous Database, and the task scope uses that older name). Both names appear across pages; treat them as the same service family and confirm the exact product name in the console before quoting it.

Provider APIs, shapes, limits and defaults change continuously. These pages were opened for this revision; no OCI command that changes state was run.
