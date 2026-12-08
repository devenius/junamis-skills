# DNS and edge

## Route 53

Route 53 does three things: domain registration, DNS routing and health checking.

- **Hosted zones**: public (internet) or private (associated with VPCs). A record in a private zone resolves only inside associated VPCs.
- **Record types**: A/AAAA, CNAME, alias records to ELB, CloudFront or S3. Alias records map a name to an AWS resource without a CNAME at the zone apex.
- **Routing policies**: simple, weighted, latency, failover, geolocation, geoproximity, multivalue. Health checks drive failover.
- **VPC Resolver**: recursive DNS inside VPCs and hybrid networks; resolver endpoints and forwarding rules for on-premises names.
- **DNS Firewall**: filter outbound DNS.
- **Profiles**: share DNS configuration across many VPCs and accounts.

Check TTLs when changing records; a long TTL delays failover. A private zone that is not associated with the VPC explains many "name does not resolve" cases.

## Elastic Load Balancing

- **ALB**: layer 7, HTTP/HTTPS, host/path routing, target groups, health checks, Lambda targets, WAF and ACM integration.
- **NLB**: layer 4, TCP/UDP, very high performance, static IPs, PrivateLink endpoint services.
- **GWLB**: layer 3 gateway for appliances.
- Enable the AZs you actually use; a load balancer with one AZ is a single point of failure.
- Health checks belong at the target group; tune to the app, not to hide a slow app.
- Cross-zone balancing spreads load; cross-AZ transfer is billed.

## CloudFront

- A CDN: origins (S3, HTTP server, ALB) and edge locations cache content close to viewers.
- Configure cache behaviors, TTLs (default object TTL is 24 hours unless origin headers or behavior override), compression and origin access control for private S3.
- Pricing is data transfer out plus requests, varying by region and feature.
- Use it for static and cacheable dynamic content; do not assume it fixes an unhealthy origin.

## Common mistakes

- CNAME at the zone apex (not allowed); use an alias.
- Private hosted zone without VPC association.
- Load balancer in one AZ.
- CloudFront caching an error or a stale object with a long TTL.
- Changing DNS before the new target is healthy.
