# Security and authorization

Deep dive for `symfony-data-security` on the SecurityBundle. Keys and attributes change across majors; confirm against `debug:config security` for the installed version.

## Pieces of the puzzle

| Piece | Config / class | Role |
|---|---|---|
| User | `UserInterface`, `PasswordAuthenticatedUserInterface` | Identity, roles, password hash |
| Provider | `security.providers` | Load a user by identifier (entity, LDAP, memory, chain) |
| Firewall | `security.firewalls` | Authenticate requests matching a pattern |
| Authenticator | `form_login`, `json_login`, `http_basic`, `access_token`, OIDC, custom | Verify credentials |
| Hasher | `security.password_hashers` | Hash and verify passwords |
| Access control | `security.access_control` | Path/route-level role checks |
| Voter | classes extending `Voter` | Attribute/subject-level decisions |
| Role hierarchy | `security.role_hierarchy` | Role implication |

## Order matters

Firewalls and access control both match the **first** matching entry. Put the most specific patterns first, end with a catch-all firewall, and make sure the login route is reachable (often under an `security: false` dev firewall or excluded from the secured one). A route outside every firewall is anonymous.

## Authenticators

- `form_login` for HTML login: `login_path`, `check_path`, `enable_csrf: true`.
- `json_login` for an API token endpoint: `check_path`, `username_path`, `password_path`.
- `access_token` for bearer tokens: configure a token extractor and handler.
- Custom authenticators implement `AuthenticatorInterface`; register them on the firewall.

Always render `error.messageKey`, never `error.message`, for authentication errors (the message may leak detail).

## Password hashing

```php
$hash = $this->hasher->hashPassword($user, $plain);   // UserPasswordHasherInterface
$ok   = $this->hasher->isPasswordValid($user, $plain);
```

`'auto'` selects the best algorithm and can migrate hashes on successful login when the repository implements `PasswordUpgraderInterface`. Never store plaintext, never compare hashes with `==`, and never log the plaintext or the hash.

## Access control and roles

```yaml
security:
    access_control:
        - { path: ^/login, roles: PUBLIC_ACCESS }
        - { path: ^/admin, roles: ROLE_ADMIN }
        - { path: ^/api, roles: IS_AUTHENTICATED_FULLY }
```

- `PUBLIC_ACCESS` is the explicit anonymous allowance.
- `IS_AUTHENTICATED`, `IS_AUTHENTICATED_FULLY`, `IS_AUTHENTICATED_REMEMBERED` encode strength of authentication.
- Roles are not tenants: a `ROLE_ADMIN` with no organization scope can read every tenant. Object-level rules belong in voters.

## Voters

```php
final class InvoiceVoter extends Voter
{
    public function __construct(private TenantContext $tenant) {}

    protected function supports(string $attribute, mixed $subject): bool
    {
        return in_array($attribute, ['VIEW', 'EDIT'], true) && $subject instanceof Invoice;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token): bool
    {
        $user = $token->getUser();
        if (!$user instanceof User) {
            return false;
        }
        if (!$subject->getOrganization()->equals($this->tenant->current())) {
            return false; // cross-tenant: always deny
        }
        return $subject->getOwner() === $user || $user->isAdminFor($subject->getOrganization());
    }
}
```

Rules: return `false` for unknown cases, never `true`; check tenant before role; keep the voter small and inject what it needs. The default strategy is `affirmative` (any `true` grants) for `ROLE_*`, while `ACCESS_GRANTED`/`ACCESS_DENIED` constants let a voter abstain (`ACCESS_ABSTAIN`).

Test the matrix: owner, other user, wrong tenant, scoped admin, unscoped admin, anonymous.

## `#[IsGranted]`

```php
#[IsGranted('EDIT', subject: 'invoice')]
public function edit(Invoice $invoice): Response { /* ... */ }
```

The subject name refers to a controller argument. Use it for controller enforcement and `denyAccessUnlessGranted()` in services; never rely on hiding UI.

## CSRF

- HTML forms: `{{ csrf_token('id') }}` plus a hidden field, validated by the framework or a form type.
- Login form: `form_login.enable_csrf: true` and the `_csrf_token` field generated with `csrf_token('authenticate')`.
- Stateless APIs don't use session CSRF; they use bearer tokens and/or SameSite cookies. That is a different threat model, not "CSRF disabled".

## Secrets

- Symfony secrets are encrypted per environment under `config/secrets/<env>/` and need a decryption key on the server (file or `SYMFONY_DECRYPTION_SECRET`).
- `APP_SECRET` must be random, stable across deploys and never committed.
- Rotate any secret that was committed; removing the file is not enough.
- Never paste `debug:container --show-arguments` output with resolved secrets.

## Related design skills

Policy theory: `authentication-authorization`. Secret lifecycle: `security-secrets`. Threat modeling: `security-threat-modeling`. Engine-level database security: `database-security`.
