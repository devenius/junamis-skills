# Sources

Dated register for the OCI compute capability. Re-check against the tenancy's console and the installed CLI.

## Version anchors

| Item | Value | Date |
|---|---|---|
| OCI CLI (latest CHANGELOG entry) | 3.98.0 | released 2026-12-08 |
| OCI CLI command reference | 3.97.0 | opened 2026-12-08 |
| Documentation check date | 2026-12-08 | this revision |

Confirm with `oci --version`. Shape catalogs and capacity are per region and AD.

## Primary pages

| Topic | Page |
|---|---|
| Compute Shapes (OCPU, flexible shapes, families) | https://docs.oracle.com/en-us/iaas/Content/Compute/References/computeshapes.htm |
| Networking Overview (VCN, subnets, gateways) | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm |
| Security Lists | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/securitylists.htm |
| Network Security Groups | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/networksecuritygroups.htm |
| Kubernetes Engine (OKE) | https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengoverview.htm |
| Functions | https://docs.oracle.com/en-us/iaas/Content/Functions/Concepts/functionsoverview.htm |
| Regions and Availability Domains | https://docs.oracle.com/en-us/iaas/Content/General/Concepts/regions.htm |
| OCI CLI CHANGELOG | https://github.com/oracle/oci-cli/blob/master/CHANGELOG.rst |

## Use notes

- The shape table documents a catalog; only `oci compute shape list` shows what your region and AD offer.
- OCPU-to-vCPU and OCPU-to-core ratios are architecture-specific; read the Shapes page section for the shape family.
- Verify limit values on the service-limits page rather than quoting them from memory.
- No instance was launched and no network changed while writing this skill.
