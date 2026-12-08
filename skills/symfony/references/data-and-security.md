# Data and security: Doctrine, transactions, firewalls and voters

Deeper material for `symfony` when a request touches persistence or authorization. The full treatment lives in `symfony-data-security`; this file is the boundary map.

## Doctrine in Symfony

- Entities are mapped with attributes: `#[ORM\Entity(repositoryClass: ...)]`, `#[ORM\Id]`, `#[ORM\GeneratedValue]`, `#[ORM\Column]`, `#[ORM\ManyToOne]`, `#[ORM\OneToMany]`.
- Repositories usually extend `ServiceEntityRepository` and are autowired by type.
- `EntityManagerInterface` is a shared service. `persist()` schedules, `flush()` executes, `remove()` schedules a delete.
- Schema changes are versioned with `make:migration` and applied with `doctrine:migrations:migrate`; never rely on `doctrine:schema:update --force` in production.

## Transactions

- One HTTP request often shares one entity manager; a flushed unit of work is a transaction, but explicit multi-step atomicity needs `EntityManagerInterface::wrapInTransaction()` or a `#[Transactional]` attribute when a third-party AOP bundle provides one (verify which is installed).
- Side effects (mail, HTTP calls, file writes, message dispatch to a sync transport) inside an open transaction hold locks for their duration. Move them after commit, or dispatch through Messenger with an outbox.
- Doctrine ORM 3 changed several semantics, including `flush($entity)` behavior; confirm the installed ORM major before relying on an old idiom.

## Validation

- Constraints live on the entity/DTO as attributes (`#[Assert\NotBlank]`, `#[Assert\Email]`, `#[Assert\Uuid]`) or in `config/validator.yaml`.
- `ValidatorInterface::validate()` returns an error list; forms integrate it automatically.
- Doctrine metadata can auto-map some constraints (`nullable=false` → `NotNull`), but that is a safety net, not a substitute for explicit input validation.

## Security model

| Concept | Where it lives | What it decides |
|---|---|---|
| User provider | `security.providers` | How a user is loaded by identifier. |
| Firewall | `security.firewalls` | Which requests are authenticated and how (form, JSON, token, OIDC). |
| Authenticator | Firewall sub-keys (`form_login`, `json_login`, `access_token`, ...) | Credential verification. |
| Password hasher | `security.password_hashers` | Hashing and migration of stored passwords. |
| Access control | `security.access_control` | Path/route-level role checks, first match wins. |
| Voter | Custom classes tagged automatically | Object- and attribute-level authorization. |
| Role hierarchy | `security.role_hierarchy` | Role implication. |

- Firewalls match the first request pattern; order is significant and a route outside every firewall is anonymous.
- `access_control` also matches the first rule; put the most specific paths first.
- `#[IsGranted('ROLE_ADMIN')]` or `#[IsGranted('EDIT', subject: 'post')]` enforces at the controller; `denyAccessUnlessGranted()` does the same in code.
- A voter implements `supports()` and `voteOnAttribute()`. The access decision manager strategy (`affirmative` by default, `unanimous`, `priority`) changes how votes combine; check it before debugging "the voter said yes but access was denied".

## Passwords and CSRF

- Hash with `UserPasswordHasherInterface::hashPassword($user, $plain)`; verify with `isPasswordValid()`.
- `password_hashers: ... : 'auto'` selects and can migrate the best algorithm.
- CSRF: `csrf_token('id')` in Twig, a hidden field, and validation on submit; `form_login.enable_csrf: true` protects the login form. Stateless APIs use a different strategy (tokens, SameSite) rather than disabling CSRF blindly.

## Secrets

- Symfony secrets are encrypted in `config/secrets/<env>/` and decrypted with a key not committed to the repository.
- `APP_SECRET` and `DATABASE_URL` must never be committed with real values.
- `debug:container` can print resolved arguments; never paste its output with secret values into a ticket or chat.

## Where to hand off

Mapping, migrations, transaction design, voter implementation, authenticator choice and secret handling belong to `symfony-data-security`. Engine-level tuning belongs to `database-performance`; transaction theory to `database-transactions`; migration mechanics to `database-migrations`.
