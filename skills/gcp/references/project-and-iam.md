# Project discovery and the IAM boundary

## Resource hierarchy

Google Cloud organizes resources as organization → folders → projects → service resources. Access policies and organization policies attached to a container are inherited by everything beneath it. The organization resource is the root; folders are optional grouping and delegation boundaries; projects are the unit that owns service resources, APIs and billing.

Key facts to use:

- Every resource except the top has exactly one parent.
- A project has a **project ID** (chosen, unique) and a **project number** (assigned, read-only). They are different identifiers; do not treat the display name as the ID.
- Managed users in a domain with an organization must create projects within an organization.
- The effective policy for a resource is the union of the policy on it and its ancestors, unless a deny policy or principal access boundary removes access.

## Discovery commands

```bash
gcloud config list
gcloud projects describe PROJECT_ID
gcloud projects get-iam-policy PROJECT_ID
gcloud resource-manager folders list --organization ORG_ID   # when permitted
gcloud services list --enabled --project PROJECT_ID
gcloud compute regions list
```

If you cannot read a parent policy, say so: the effective access is then partially unverified.

## IAM model

- **Principal** (formerly "member"): a user, group, service account, or federated identity.
- **Role**: a bundle of permissions. Basic (Owner/Editor/Viewer), predefined, or custom.
- **Allow policy**: bindings of roles to principals on a resource.
- **Deny policy**: removes permissions even when a role grants them.
- **Principal access boundary**: limits the resources a principal may touch.
- **IAM Conditions**: attribute-based conditions on a binding.
- **Privileged Access Manager**: temporary, requestable access.

Unified Access Policies are a preview feature; mark them as preview if present.

## Boundary checklist

1. Who can administer IAM on the project, folder and organization? That is the real control plane.
2. Which service accounts exist, what runs as each, and which have exported keys?
3. Is there a break-glass identity, and is it monitored?
4. Are roles granted to groups rather than individuals?
5. Are basic roles present in production?
6. Is a deny policy or access boundary in force, and does it break a legitimate path?

## Workload identity

Prefer, in order: attached service account (same project), Workload Identity Federation (external identity), GKE Workload Identity. Export a key only when no alternative exists, and then set expiry, restrict creation with organization policy, store it off the source tree and rotate it.

## Reporting

State project ID and number, hierarchy path, principal inspected, what was read, what was not, and the date. Never paste policy contents that include secrets; summarize roles and principals.
