# Private connectivity

## VPC endpoints

Two families:

- **Gateway endpoints**: S3 and DynamoDB. You add them to a route table; they do not use security groups or cost per hour the same way interface endpoints do. Policies can restrict which buckets/tables are reachable.
- **Interface endpoints (AWS PrivateLink)**: an ENI in your subnet with a security group, for most AWS services and for your own or partner services. They consume subnet IPs and are billed per hour and per GB.

Endpoint policies can limit access; by default they allow full access through the endpoint. A private subnet with no NAT and no endpoint for a service simply cannot reach it.

## AWS PrivateLink

PrivateLink privately connects a VPC to services and resources as if they were local, without an internet gateway, NAT device, public IP, Direct Connect or Site-to-Site VPN. Use it to:

- Reach AWS services privately from private subnets.
- Consume a service another account exposes (endpoint service).
- Consume SaaS or partner services.
- Reach VPC resources and service networks.

The provider creates an endpoint service backed by a Network Load Balancer (or similar); the consumer creates an interface endpoint. DNS and security groups still apply.

## Hybrid connectivity

- **Site-to-Site VPN**: IPsec over the internet; quick to set up, dependent on internet quality.
- **Direct Connect**: dedicated private link to AWS; higher setup effort.
- **Transit Gateway**: attach VPCs, VPNs and Direct Connect into one route domain.

## Design checklist

1. Which AWS services must private subnets reach?
2. Is there a gateway endpoint for it (S3/DynamoDB), or an interface endpoint?
3. Does the endpoint's security group allow the source?
4. Does the endpoint policy restrict to the intended resources?
5. Does DNS resolve the service name to the private endpoint (private DNS enabled)?
6. For on-premises, is there a resolver rule and a route?
7. Have you accounted for IP consumption and hourly cost?

## Anti-patterns

- Defaulting to NAT gateway for everything, then discovering the bill.
- An interface endpoint with a wide-open security group.
- Relying on a private endpoint while the application still uses a public URL that resolves publicly.
- Forgetting DNS when creating the endpoint.
