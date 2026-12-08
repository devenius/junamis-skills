# IAM and the network boundary

## Least-privilege method

1. **Start from the task, not the person.** What exact actions are needed?
2. **Find the narrowest predefined role** that contains them (`gcloud iam roles describe ROLE`).
3. **Grant on the smallest resource** that covers the need: a table, a bucket, a service, a project.
4. **Prefer groups** over individuals; **one service account per workload**.
5. **Set a condition or expiry** for temporary access, or use Privileged Access Manager.
6. **Record the grant**, its reason and its owner.

### Roles to avoid in production

- Basic roles: `roles/owner`, `roles/editor`, `roles/viewer`.
- `roles/iam.securityAdmin` without a reason.
- `roles/iam.serviceAccountUser` on a broad scope: it allows impersonation.
- `roles/iam.serviceAccountTokenCreator` on a broad scope.

### Service account keys

- Prefer attached identity, Workload Identity Federation, or GKE Workload Identity.
- If a key is unavoidable: set expiry, disable key creation with organization policy elsewhere, keep it out of source and images, rotate it.
- If leaked: disable and rotate first, then investigate. Deleting from the repo is not enough; history retains it.

### Organization policy

Constraints such as disabling service account key creation or upload apply at the organization and can be overridden per project. Check the effective constraint, not just the project.

## Network boundary

- A VPC network is global; subnets are regional.
- Implied firewall rules block all ingress and allow all egress; the `default` network adds permissive rules (for example internal allow). Do not treat `default` as secure.
- Use narrow source ranges, target tags/service accounts, and IAP or a private path instead of `0.0.0.0/0` on management ports.
- Shared VPC centralizes the network in a host project while service projects attach. Understand who can create subnets and firewall rules.
- Private Google Access, Private Service Connect and private services access keep traffic off the public internet for Google APIs and services.
- Cloud NAT provides egress for private instances.

### Boundary checklist

1. Which resources have external IPs?
2. Which firewall rules allow ingress from the internet, and to which ports?
3. Which services are reachable only privately?
4. Is there a documented egress path, and is it monitored?
5. Who can change firewall and IAM, and is that change audited?

## Read-only verification

```bash
gcloud projects get-iam-policy PROJECT_ID
gcloud iam service-accounts list
gcloud iam service-accounts keys list --iam-account SA_EMAIL
gcloud resource-manager org-policies describe CONSTRAINT --project PROJECT_ID
gcloud compute firewall-rules list
gcloud compute instances list --format="table(name,zone,networkInterfaces[0].accessConfigs[0].natIP)"
```
