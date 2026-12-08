# Authorization

## When to load this reference

Load when designing or repairing object-level access control: policies, gates, ownership, tenancy, admin scope, or an IDOR report.

## Vocabulary

- **Authentication** answers "who are you" (guard, session, token).
- **Authorization** answers "may this principal do this to this object" (gate, policy).
- Middleware presence is not authorization. A route behind `auth` only proves a user is known.

## Policy discovery

- `php artisan make:policy InvoicePolicy --model=Invoice` creates `app/Policies/InvoicePolicy.php`.
- Laravel auto-discovers `App\Models\Invoice` → `App\Policies\InvoicePolicy`. Custom namespaces are registered with `Gate::policy(Invoice::class, InvoicePolicy::class)`.
- Methods: `viewAny`, `view`, `create`, `update`, `delete`, `restore`, `forceDelete`, plus domain abilities (`approve`, `refund`).
- `Gate::before` runs before every policy. Use it only for a narrow, tested super-admin rule; it bypasses everything.

## Enforcing

| Place | Example | Use when |
|---|---|---|
| Controller | `$this->authorize('update', $invoice)` | One action |
| FormRequest | `authorize()` returns a gate result | Validation and authorization together |
| Middleware | `->can('update', 'invoice')` | Route-level, resource in the route |
| Blade | `@can('update', $invoice)` | UI hint only; never the only check |
| Query scope | `Invoice::whereBelongsTo($user->organization)` | The lookup itself must be scoped |

`php artisan make:controller InvoiceController --model=Invoice --resource` can generate `authorizeResource`, which maps each REST action to its policy method. Understand the mapping before relying on it.

## Ownership and tenancy

```php
public function update(User $user, Invoice $invoice): bool
{
    return $invoice->organization_id === $user->organization_id
        && $user->can('manage-invoices');
}

public function view(User $user, Invoice $invoice): bool
{
    return $invoice->organization_id === $user->organization_id;
}
```

- Check both the object relation and any role/ability.
- Admin is not a bypass by default: scope an admin to a tenant unless the product says otherwise.
- Prefer scoped route binding or an explicit tenant check so a cross-tenant ID never resolves.
- Soft-deleted and trashed records: decide whether they are visible, and test it.

## 403 versus 404

- `403` confirms the object exists. Use it when existence is not sensitive.
- `404` hides existence. Use it for private records, cross-tenant IDs and enumeration-prone resources.
- Be consistent per resource; mixing them leaks timing and status information.

## Deny by default

- A missing policy method should fail closed. Test the guest, other user, wrong tenant and admin cases.
- Do not return `true` from a catch-all gate.
- Policies are not a substitute for validation of *what* the user submits; see the next reference.

## Failure patterns

| Pattern | Why it fails | Fix |
|---|---|---|
| `auth` only | Any logged-in user acts on any ID | Resource policy |
| Policy ignores the object | Only checks the user | Check ownership/tenant |
| Blade-only `@can` | Hidden button, open endpoint | Enforce on the server |
| Global `Gate::before` | Bypasses every policy | Narrow, scoped, tested |
| Cross-tenant binding | Implicit binding resolves first | Scope the binding |
| Inconsistent status | Enumeration via 403/404 | One documented policy |

## Verification

- Feature tests per action: owner 200, other user 403/404, wrong tenant 404, admin as designed, guest 401/302.
- Assert the database is unchanged after a denied request.
- A policy unit test for the matrix, separate from HTTP.
