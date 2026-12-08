# Sources for AWS networking

Checked 2026-12-08.

| Topic | Source | Checked |
|---|---|---|
| Amazon VPC overview | https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html | 2026-12-08 |
| Security groups | https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html | 2026-12-08 |
| Network ACLs | https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html | 2026-12-08 |
| Route 53 overview | https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html | 2026-12-08 |
| AWS PrivateLink overview | https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html | 2026-12-08 |
| Application Load Balancer | https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html | 2026-12-08 |
| Amazon CloudFront overview | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html | 2026-12-08 |
| AWS CLI (version 2 is current major) | https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html | 2026-12-08 |

## Version anchors and caveats

- **AWS CLI v2** is current; record `aws --version`.
- **VPC quotas** (subnets, rules, endpoints, ENIs) change; confirm on the VPC quotas page.
- **CloudFront default TTL** is documented as 24 hours at this check; origin headers and cache behaviors override it.
- **Endpoint availability** varies by region and service; confirm in the console.
- No prices or quota numbers are asserted in this skill.
