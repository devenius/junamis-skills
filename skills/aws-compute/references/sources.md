# Sources for AWS compute

Checked 2026-12-08.

| Topic | Source | Checked |
|---|---|---|
| Amazon EC2 overview | https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html | 2026-12-08 |
| Amazon ECS overview and capacity options | https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html | 2026-12-08 |
| AWS Lambda overview and primitives | https://docs.aws.amazon.com/lambda/latest/dg/welcome.html | 2026-12-08 |
| Amazon EC2 Auto Scaling | https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html | 2026-12-08 |
| Application Load Balancer | https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html | 2026-12-08 |
| AWS CLI (version 2 is current major) | https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-welcome.html | 2026-12-08 |

## Version anchors and caveats

- **AWS CLI v2** is the current major CLI; patch releases ship frequently, so record `aws --version`.
- **Lambda duration and concurrency limits** are stated on the official Lambda pages and change over time; confirm before relying on a number.
- **Instance types and purchase options** evolve; confirm availability per region.
- **Container capacity options** (Fargate, EC2, Managed Instances, Anywhere) are current as of the ECS page; confirm which are available in your region.
- No prices, quotas or defaults are asserted in this skill.
