# Parameters and CSRF

Load this when reviewing mass assignment, nested attributes or forgery protection.

## Strong parameters

```ruby
# require + permit
def account_params
  params.require(:account).permit(:name, :timezone, :avatar)
end

# Rails 8.1 expect: requires the key and permits the shape
def account_params
  params.expect(account: [:name, :timezone, :avatar])
end
```

`expect` raises (400 Bad Request) when the key is missing or the shape is wrong. `permit` returns an empty hash instead. Neither is an authorization mechanism: permitted fields still need a policy for the record.

## What never comes from the client

- role, admin, staff, superuser flags;
- tenant, account, organization ids;
- balances, credits, prices, totals;
- status transitions that require a business rule;
- `lock_version` is the exception: it must round-trip from the client for optimistic locking, but it is not trusted for anything else;
- `id` on nested children, unless the parent scope is enforced.

Assign them on the server:

```ruby
account = current_user.accounts.build(account_params)
account.plan = Plan.find_by!(code: "free")   # server decision
```

## Nested attributes

```ruby
class Order < ApplicationRecord
  has_many :line_items, inverse_of: :order
  accepts_nested_attributes_for :line_items, allow_destroy: true, reject_if: :all_blank
end

def order_params
  params.expect(order: [:customer_id, line_items_attributes: [:id, :product_id, :quantity, :_destroy]])
end
```

- `reject_if: :all_blank` avoids empty rows becoming invalid records.
- `:id` plus `allow_destroy` means a client can name a child id. Scope the parent (`current_user.orders.find`) so the id cannot point at another user's row.
- Validate that the line item belongs to the order in the model or by scoping the association.
- Watch for `_destroy` on required associations leaving an invalid parent.

## permit pitfalls

| Pattern | Risk |
|---|---|
| `params.permit!` | Every current and future column |
| `expect(model: {})` | Entire hash permitted; Rails guide explicitly warns |
| `permit(tags: [])` | Any array of scalars; validate length and members |
| `permit(metadata: {})` | Any nested hash; validate keys |
| `permit(:id)` on update | Client can reassign the primary key |
| `permit(:email)` on an admin form | Account takeover without a re-auth step |

## CSRF

Rails verifies the authenticity token for non-GET requests in full-stack apps.

```ruby
protect_from_forgery with: :exception   # enabled by default in Rails 8.1; confirm load_defaults
```

- Forms and `form_with` include the token; JavaScript requests need the meta tag or `form_authenticity_token`.
- `skip_before_action :verify_authenticity_token` must be justified per controller. Valid reasons: stateless bearer-token API, signature-verified webhook, no session at all.
- API-only mode omits session middleware and CSRF; adding cookie authentication reintroduces the risk.
- SameSite cookies are defense in depth, not a replacement; the Rails 8.1 security release fixed a missing `SameSite` attribute on session cookies.
- JSON with a cookie session is CSRF-vulnerable. Require a custom header or token if the browser sends cookies.

## Abuse tests

```ruby
# Extra field ignored
patch account_path(account), params: { account: { name: "x", role: "admin" } }
assert_equal "member", account.reload.role

# Another user's record
sign_in other_user
get invoice_path(invoice)
assert_response :not_found   # or :forbidden, consistently

# CSRF (disable forgery protection only in the specific test harness where needed)
```

## Checklist

- [ ] Permit list is explicit and excludes privilege/tenant fields.
- [ ] Nested ids are scoped to the parent.
- [ ] Every CSRF skip has a written reason and an alternative control.
- [ ] Sensitive parameters are filtered from logs.
- [ ] Abuse tests submit extra fields and foreign ids.
