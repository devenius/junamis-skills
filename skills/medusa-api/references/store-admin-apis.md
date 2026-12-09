# Store and Admin APIs

## When to load this reference

Load when choosing an API surface, handling publishable or secret API keys, or scoping data between customers and merchants. Verified 2026-12-09.

## Two surfaces

| | Store API | Admin API |
|---|---|---|
| Prefix | `/store` | `/admin` |
| Caller | Storefront, customer, anonymous shopper | Admin user, back-office integration, secret key |
| Default protection | Public, except `/store/customers/me` | Protected |
| Credential | Publishable API key plus optional customer auth | User session, bearer token or secret API key |
| Reference | <https://docs.medusajs.com/api/store> | <https://docs.medusajs.com/api/admin> |

The `/auth` routes serve both surfaces' login and registration and have their own CORS setting.

## API keys

There are two types:

- **Publishable** (`type: "publishable"`): a public key used by clients such as a storefront. It is not a secret. It identifies the store/sales channel for Store API requests.
- **Secret** (`type: "secret"`): a credential for the Admin API. Send it with HTTP Basic authentication:

```bash
curl http://localhost:9000/admin/products \
  -H 'Authorization: Basic {secret_api_key}'
```

Sending a secret key as `Authorization: Bearer ...` returns 401.

The `token` is the usable key; `redacted` shows a safe display form. Revoking sets `revoked_at` and makes the token unusable. A secret key acts as the admin user recorded in `created_by`.

## Publishable keys and sales channels

A publishable key is associated with sales channels. Store API requests use it to scope which products and prices are visible. Never put a secret key in a storefront, browser bundle or mobile app.

## Customer scoping

For `/store/customers/me` and custom customer routes, read `req.auth_context?.actor_id` and filter by it. A customer must never be able to read or mutate another customer's records by changing an ID in the request.

## Admin scoping

Admin routes act on merchant-wide data. That makes authorization critical: a valid admin session is not a grant to every operation when RBAC is installed. Check the required policy or rely on the module's route checks.

## Custom routes

- Put customer-facing routes under `/store` when they follow store semantics.
- Put back-office routes under `/admin` when they need admin protection.
- Use a custom prefix only when neither fits; then apply authentication and CORS explicitly.
- Do not opt out of default authentication (`AUTHENTICATE = false`) merely to let a client reach an admin route.

## Overriding core routes

Medusa's core routes cannot have their middleware removed. Replicate the route at the same path with the desired middleware and the same (or a documented) contract. Overriding increases upgrade risk; record it.

## Response conventions

- Return JSON with explicit fields; do not serialize ORM entities wholesale.
- Paginate lists with a stable shape (offset/limit plus count).
- Use the correct status and `MedusaError` type.
- Do not expose another actor's data because a query lacked a filter.

## Checklist

- [ ] The surface matches the caller and the data.
- [ ] Publishable keys never appear where a secret is needed, and vice versa.
- [ ] Secret keys are sent with HTTP Basic.
- [ ] Customer routes filter by `actor_id`.
- [ ] Admin routes have authorization, not only authentication.
- [ ] No secret is embedded in a client bundle.
- [ ] Overridden routes are recorded as upgrade risks.
