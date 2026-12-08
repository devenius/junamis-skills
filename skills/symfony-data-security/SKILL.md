---
name: symfony-data-security
description: "Use for Symfony persistence and trust boundaries: Doctrine ORM mappings and repositories, migrations, transaction ownership, the Validator, SecurityBundle authentication and authorization, firewalls and access control, voters, CSRF, password hashing and Symfony secrets. Owns how data is stored, validated and who may act on it; it does not own container wiring, Messenger workers, deployment or PHP language mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: symfony
  category: backend
  kind: capability
---

# Symfony data and security

## Purpose and activation

This skill owns the two boundaries where Symfony applications lose data or trust: persistence through Doctrine, and access decisions through the SecurityBundle. Most serious incidents are neither exotic nor framework-specific: a controller trusts an id from the URL, a voter is never called because the firewall does not cover the route, a migration runs without a backup, or a flush holds a lock while mail is sent.

The outcome is a mapped and migrated schema, an explicit transaction boundary, validated input, and an authorization decision enforced in code and covered by allowed/denied tests.

Activate when:

- adding or changing Doctrine entities, relations, repositories or migrations;
- designing or fixing a transaction around writes and side effects;
- adding validation constraints to entities or DTOs;
- configuring firewalls, authenticators, user providers, password hashers or `access_control`;
- implementing or debugging a voter, `#[IsGranted]` or role hierarchy;
- handling CSRF for forms, passwords or secrets.

Version anchor, verified 2026-12-08: Symfony 8.2.0 is stable and requires PHP 8.4.0; Symfony 7.4.25 is the LTS and requires PHP 8.2.0. Doctrine ORM 3 removed annotation mapping and changed unit-of-work semantics from ORM 2. Discover the installed Symfony, Doctrine ORM and PHP versions before using a specific attribute or method.

## When not to use

- **Service wiring, decoration, routes, Messenger bus topology**: use `symfony-architecture`.
- **Worker operation, cache, environment or deployment**: use `symfony-operations`.
- **Broad, unclear Symfony work**: start at `symfony`.
- **Generic HTTP contract design**: use `api-design`/`api-design-rest`.
- **Auth protocol design independent of Symfony** (OIDC, session theory): use `authentication`, `authentication-authorization`, `security`.
- **Database engine tuning, isolation levels, migration mechanics**: use `database`, `database-performance`, `database-transactions`, `database-migrations`.
- **Secret lifecycle and threat modeling**: use `security-secrets`, `security-threat-modeling`.
- **PHP language or package mechanics**: use `php`, `php-language`, `php-composer`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `php bin/console --version`, `composer.lock` for `symfony/security-bundle`, `doctrine/orm`, `doctrine/doctrine-bundle`, `symfony/validator` |
| Database | `DATABASE_URL`, `config/packages/doctrine.yaml`, engine and version, migration table state (`doctrine:migrations:status`) |
| Entities | Mapping style (attributes only in ORM 3+), repository classes, relations, fetch modes, cascade settings |
| Transactions | Where `flush()` is called, explicit `wrapInTransaction`, side effects around writes |
| Validation | Entity/DTO constraints, `auto_mapping`, form types, groups |
| User model | `security.yaml` providers, `UserInterface`/`PasswordAuthenticatedUserInterface`, roles field |
| Firewalls | Firewall order and patterns, authenticators, `stateless` vs session, access control rules |
| Authorization | `role_hierarchy`, voters (`debug:container --tag=security.voter`), `#[IsGranted]` usage, decision strategy |
| CSRF | Form types, `csrf_token()` in templates, `form_login.enable_csrf`, stateless-token strategy |
| Secrets | `config/secrets/`, decryption key availability, `APP_SECRET`, env vars |
| Tests | `WebTestCase`/`KernelTestCase`, fixtures, database reset strategy, denied-path coverage |
| Quality gates | `php bin/phpunit`, static analysis, migration dry-run |

```bash
php bin/console about
php bin/console doctrine:migrations:status
php bin/console debug:config doctrine
php bin/console debug:config security
php bin/console debug:container --tag=security.voter
php bin/console lint:container
```

If the database, broker or PHP binary is unavailable, say so and do not claim a migration or test ran.

## Workflow

1. **Establish anchors.** Record Symfony, Doctrine ORM, Doctrine Migrations and PHP versions, and the database engine.
2. **Baseline.** Inspect the entity, repository, migration state, user provider, firewall and existing voters before changing anything. Run the relevant tests to see the current behavior.
3. **Bound the task.** Decide whether it is persistence, validation, authentication, authorization or secrets, and name the sibling or cross-domain skill that owns anything outside it.
4. **Design the smallest change.** One mapping change with its migration, one transaction boundary, one voter for one subject, or one firewall rule. Avoid bundling a schema change with a policy change.
5. **Implement.**
   - Doctrine: attribute mapping, a repository method or a migration generated and reviewed.
   - Transactions: explicit boundary; move side effects after commit or into Messenger with an outbox.
   - Validation: constraints at the input boundary, not only on the entity.
   - Security: firewall/access-control order, authenticator, hasher, voter with `supports()` and `voteOnAttribute()`.
6. **Verify.**
   - `doctrine:migrations:diff`/`status`, then migrate on a disposable copy.
   - Allowed and denied tests for each role and subject; assert unchanged rows on denial.
   - A forged CSRF request is rejected; a wrong password fails; a valid one succeeds.
7. **Report.** State schema/mapping changes, migration plan and rollback, policy changes, tests run and their results, and residual risk.

### Ownership map

| Concern | Owner |
|---|---|
| Entity mapping, repository query, migration | This skill |
| Transaction boundary and side effects | This skill (with `database-transactions`) |
| Validation constraints | This skill (with `backend-validation`) |
| Firewall, authenticator, provider, hasher | This skill |
| Voter, `#[IsGranted]`, role hierarchy | This skill |
| CSRF, secrets | This skill (with `security-secrets`) |
| Container aliases, decoration, route declaration | `symfony-architecture` |
| Messenger transport, worker, deploy | `symfony-operations` |

### Doctrine and migrations

- Map with attributes (`#[ORM\Entity]`, `#[ORM\Column]`, `#[ORM\ManyToOne]`, `#[ORM\OneToMany]`). ORM 3 no longer supports annotations.
- Generate migrations with `make:migration` or `doctrine:migrations:diff`, then **read** the SQL: a type change or column rename can appear as drop + add and lose data.
- Migrations run in production: require a backup, a reviewed down path and a maintenance or online-DDL plan; never use `doctrine:schema:update --force` there.

### Transactions

- A `flush()` runs in a transaction; multiple writes need an explicit boundary (`wrapInTransaction` or a service-level transaction).
- Keep the transaction short: no mail, HTTP calls, file writes or synchronous message dispatch with side effects inside it. For events with side effects, use an outbox: persist the message in the same transaction, dispatch after commit.

### Security bundle

- Firewalls match the first request pattern; a route outside every firewall is anonymous. `access_control` also matches first. Order is a security decision.
- Authenticators verify credentials; providers load the user; hashers store and verify passwords; voters decide on attributes and subjects.
- `#[IsGranted('ROLE_X')]` or `denyAccessUnlessGranted('EDIT', $post)` enforces in the controller; never rely on hiding a link. The decision strategy (`affirmative` default, `unanimous`, `priority`) changes how votes combine.

### Voters

```php
final class PostVoter extends Voter
{
    protected function supports(string $attribute, mixed $subject): bool
    {
        return $attribute === 'EDIT' && $subject instanceof Post;
    }
    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token): bool
    {
        $user = $token->getUser();
        // decide from the user, the subject and its tenant; return false by default
    }
}
```

Test each branch: owner allowed, other user denied, wrong tenant denied, admin allowed only within its scope, anonymous denied.

### Passwords, CSRF and secrets

- Hash with `UserPasswordHasherInterface`; verify with `isPasswordValid()`. `'auto'` selects and migrates the best hasher. CSRF: `csrf_token('id')` in the form plus validation on submit; enable it for login forms, and give stateless APIs tokens or SameSite cookies rather than a blanket disable.
- Secrets live in the encrypted vault or environment, never in the repository. `APP_SECRET` must be stable across deploys or signed URLs and remember-me cookies break.

## Correctness, security and operations

**Correctness.** Flush after all changes; Doctrine tracks managed entities. Detached entities from a serialized message must be re-fetched. Lazy relations inside a loop cause N+1. A migration that is not idempotent fails on retry. Voter `supports()` returning false silently delegates to other voters.

**Security.** Object-level authorization is mandatory for any id from the client. Deny by default: a voter that returns true on an unknown case is an incident. Never log passwords, tokens, hashes or secrets. Mass assignment from request arrays to entities is a vulnerability; use DTOs and explicit mapping. CSRF protects cookie-based state changes; do not disable it to make a test pass.

**Operations.** Migrations and firewall changes affect all users: rehearse in staging, keep a rollback, and require explicit approval before production. A long migration locks tables. A new firewall rule can lock out admins or open a route.

**Version-dependent advice.** Symfony 8.x requires PHP 8.4 and removes APIs deprecated through 7.x; 7.4 LTS supports PHP 8.2. Doctrine ORM 3 removed annotation mapping and changed some flush and lazy-loading behavior. Security config keys and the `#[IsGranted]` subject argument have evolved; verify against the installed versions and `UPGRADE-*.md`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Missing object authorization (IDOR) | A second user can read or edit by changing the id | Add a voter or scoped query; assert unchanged rows on denial |
| Route outside the firewall | Security profiler shows "Authenticated: no" for a protected URL | Fix firewall pattern or `access_control`; add a denied-path test |
| Voter never called | `debug:container --tag=security.voter` lacks it; wrong `supports()` | Fix `supports()`/subject; ensure autoconfiguration registered it |
| Migration drops data | Review the generated SQL; type change looks like drop + add | Write an explicit, reversible migration; back up; dry-run |
| Locks held during side effects | Slow requests, lock waits | Move mail/HTTP/dispatch after commit or into an outbox |
| N+1 query | Profiler query count grows with rows | Fetch-join or eager loading; batch |
| Password migration breaks login | Old hashes rejected after config change | Keep the old hasher, migrate on successful login, test both |
| Secret committed | `git log -p` shows it; scanner alert | Rotate immediately, remove from history, move to vault |
| CSRF disabled to unblock | Forms submit without tokens | Restore tokens; fix the template or session; test forged request rejection |

Detailed catalogue: [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
php bin/console doctrine:migrations:status
php bin/console doctrine:migrations:migrate --dry-run
php bin/console debug:config security
php bin/console lint:container
php bin/phpunit tests/<area>
```

Task-specific evidence:

- a migration diff showing intended schema change and nothing else, run on a disposable database;
- an allowed/denied test matrix for each role, tenant and subject, asserting rows unchanged on denial;
- a forged-CSRF test and a wrong/right password test;
- a query-count check for a changed repository method;
- the exact environment and database used.

Complete when:

- Symfony, Doctrine ORM, Doctrine Migrations, PHP and database versions are recorded;
- mapping, migration plan and rollback are stated;
- the transaction boundary and side-effect placement are explicit;
- every authorization rule has an allowed and a denied test;
- secrets are confirmed absent from the repository;
- checks that ran are reported with results, and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family links are advisory, not transitive.

- `symfony` — family entry point for broad work.
- `symfony-architecture` — container wiring, routes, Messenger bus topology.
- `symfony-operations` — workers, cache, environment, deployment.
- `backend`, `backend-validation`, `backend-data-access` — generic server-side patterns.
- `php`, `php-language` — language and type mechanics.
- `database`, `database-transactions`, `database-migrations`, `database-security`, `database-performance` — engine behavior behind Doctrine.
- `authentication`, `authentication-authorization`, `security`, `security-secrets` — identity, policy and secret design.
- `testing`, `testing-integration`, `backend-testing` — test strategy and fixtures.
- `laravel-security` and `laravel-data` — the peer framework's equivalents, for comparison only.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies, and nothing is installed, copied or bundled. First-party fallback: this skill, `symfony` and the selected sibling.

## Sources

- Symfony, *Security* (firewalls, `access_control`, `password_hashers`, providers, CSRF, voters, `#[IsGranted]`). https://symfony.com/doc/current/security.html — accessed 2026-12-08.
- Symfony, *Databases and the Doctrine ORM* (entities, migrations, repositories, `EntityManagerInterface`, validation auto-mapping). https://symfony.com/doc/current/doctrine.html — accessed 2026-12-08.
- Symfony, *Releases* (8.2.0 requires PHP 8.4.0; 7.4.25 requires PHP 8.2.0). https://symfony.com/releases — accessed 2026-12-08.
- Symfony, `releases.json` (`min_php_requirements`). https://symfony.com/releases.json — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Doctrine and transactions](references/doctrine-and-transactions.md) | Mapping, repositories, migrations, flush boundaries and side effects |
| [Security and authorization](references/security-and-authorization.md) | Firewalls, authenticators, hashers, voters, CSRF and secrets |
| [Failure modes](references/failure-modes.md) | Diagnosing IDOR, firewall gaps, migration loss, lock waits or N+1 |
| [Sources](references/sources.md) | Confirming version, page or date behind a claim |
