# Password hashing and migration

## When to load this reference

Load when choosing or reviewing a password hash, setting or raising cost parameters, defining a stored hash format, adding a pepper, or migrating legacy hashes. Do not load it for MFA enrollment, reset tokens or session design.

## Algorithm choice

| Algorithm | Use when | Avoid when |
|---|---|---|
| Argon2id | Default for new passwords on any platform with a vetted implementation | The runtime has only an unmaintained binding, or a FIPS-only policy forbids it |
| scrypt | Argon2id is unavailable; memory-hard hashing is still required | Memory per login is tightly capped below the chosen parameter set |
| bcrypt | Legacy compatibility or a platform where it is the only slow hash | New design where Argon2id or scrypt is available; passwords may exceed 72 bytes |
| PBKDF2-HMAC-SHA-256 | FIPS-140 validation is mandatory | A memory-hard option is available and FIPS is not required |
| MD5, SHA-1, SHA-256, custom `salt+hash` | Never for password storage | Any password or recovery-code storage |

Use the maintained library that ships with the framework or a reviewed cryptography package. Do not compose a hash from primitives, do not reuse a salt, and do not encrypt passwords where a hash is intended.

## Parameter baselines

These are OWASP minimums as reviewed on 2026-12-07. Treat them as a floor, then benchmark on the target hardware. NIST requires a cost factor "as high as practical without negatively impacting verifier performance" and expects it to rise over time.

| Algorithm | Minimum configuration | Notes |
|---|---|---|
| Argon2id | `m=19456` KiB (19 MiB), `t=2`, `p=1` | Equivalent alternatives: 46 MiB/t=1; 12 MiB/t=3; 9 MiB/t=4; 7 MiB/t=5 |
| scrypt | `N=2^17`, `r=8`, `p=1` | Lower-memory equivalents raise `p`; total memory is roughly `128 * N * r` bytes |
| bcrypt | Cost 10 or higher | 72-byte input limit for most implementations; cost 12 is common where latency allows |
| PBKDF2-HMAC-SHA-256 | 600,000 iterations | PBKDF2-HMAC-SHA-512: 220,000; SHA-1: legacy only |

Parallelism (`p`) does not multiply memory or act as extra iterations. Do not raise `p` as a substitute for memory or time cost.

## Benchmarks and capacity

1. Run the real library on hardware and a runtime comparable to production, at the anticipated concurrency.
2. Measure single-hash verification latency and sustained logins per second. A common target is well under one second per hash, but the product's login latency budget decides.
3. Size the worker pool for peak login rate, including reset and MFA verification. Hashing on the event loop or in a single process is a denial-of-service vector.
4. Record algorithm, parameters, hardware, date and measured p95. Re-benchmark on major instance or library changes.
5. Never lower the cost to make a latency test pass. Add capacity, queue, or move hashing to a dedicated pool; if a temporary reduction is approved, record the owner and expiry.

## Versioned stored format

Store everything needed to verify and to decide whether to rehash. The PHC string format is a portable choice:

```
$argon2id$v=19$m=19456,t=2,p=1$<base64-salt>$<base64-hash>
$scrypt$ln=17,r=8,p=1$<base64-salt>$<base64-hash>
$2b$12$<22-char-salt><31-char-hash>
```

| Field | Why it matters |
|---|---|
| Algorithm and variant | Selects the verifier; prevents algorithm confusion |
| Version | Detects an implementation upgrade |
| Parameters | Enables rehash-on-login when the target changes |
| Salt | Unique per password; stored beside the hash |
| Hash | Fixed-length output of the chosen function |
| Pepper version (optional) | Allows key rotation without guessing which key was used |

If the column stores a fixed-width legacy value, add a new column rather than overwriting it in place. A nullable `password_hash_v2` plus a `hash_scheme` discriminator allows dual reads during cutover.

## Verification rules

- Verify with the library's constant-time comparison, not `===` on hex strings.
- Parse the stored format defensively: reject unknown algorithms, absurd parameters and malformed salts with a generic authentication failure, and log the format error without the hash.
- Enforce the algorithm allowlist at verification time. A stored value that claims `md5` must not cause the server to run MD5 unless the migration explicitly allows it.
- Rehash after a successful verification when the stored parameters are below target or the algorithm is deprecated. Do the rehash before responding where latency allows, or enqueue it with a durable job; never block on it indefinitely.
- A failed rehash must not fail the login; record it and retry on the next success.
- Cap password input length before hashing (for example 1,024 bytes) to bound CPU and memory, while accepting at least 64 characters. Reject over-limit input with the same generic error.

## Peppers and keyed hashing

A pepper is a shared secret applied in addition to per-password salts. Prefer post-hash HMAC (`HMAC-SHA-256(pepper, argon2_output)`) so the password hash algorithm and the keyed step are independent.

- Generate the pepper with a CSPRNG and store it in a secret manager or HSM, never in the database or the repository.
- Include a pepper version in the stored record so rotation is possible.
- Rotating a pepper without the plaintext requires either re-hashing on next login (verify the old pepper version first) or a forced reset for dormant accounts.
- A lost pepper is a total password reset event for every account using it. Document that consequence before enabling it.
- Peppering does not fix a fast hash; it only raises the cost of offline cracking when the database alone leaks.

## Migration

| Legacy state | Safer path |
|---|---|
| MD5/SHA-1/SHA-256 unsalted | Treat as compromised. Dual-verify the legacy hash, rehash to Argon2id on success, force reset for accounts that do not return, and notify users. |
| Fast hash with a salt | Same as above; an in-place salt does not make a fast hash slow. |
| bcrypt at low cost | Verify, then rehash at the target cost on success. Keep the old cost readable during the transition. |
| bcrypt with >72-byte passwords | Detect pre-hashed or truncated inputs; migrate to a scheme without the limit and force a reset where the original cannot be recovered. |
| Unsupported or unknown format | Fail closed for login, offer reset, and preserve a support path; do not silently accept. |
| Layered `bcrypt(md5(password))` | Verify the layer, then replace with a direct Argon2id hash on next login; never keep the layer for new passwords. |

Operational rules for migration:

1. Ship dual verification and lazy upgrade before changing registration.
2. Monitor legacy-verification volume and failure rate by cohort; a spike after cutover usually means truncated input or a normalization change.
3. Set a date after which legacy verification is disabled, and prepare reset and support capacity for dormant accounts.
4. Keep a bounded exception for accounts that cannot reset (for example service accounts) with an owner and compensating control.
5. Test with synthetic old-format hashes; never copy production hashes into a test environment.

## Review checklist

- [ ] Algorithm is memory-hard and comes from a maintained library.
- [ ] Parameters meet the baseline and were benchmarked on comparable hardware.
- [ ] The stored format carries algorithm, parameters, salt and a version.
- [ ] Verification is constant-time and uses an algorithm allowlist.
- [ ] Rehash-on-login is implemented, non-fatal and observable.
- [ ] bcrypt's 72-byte limit or PBKDF2's input behavior is handled explicitly.
- [ ] Pepper, if used, lives outside the database, has a version, and has a rotation plan.
- [ ] Legacy verification has a cutover date, reset path and monitoring.
- [ ] No password, hash or pepper appears in logs, fixtures or analytics.

## Sources

- OWASP, *Password Storage Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — accessed 2026-12-07.
- NIST SP 800-63B-4, *Digital Identity Guidelines: Authentication and Lifecycle Management*, July 2025, §3.1.1.2. https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-07.
- RFC 9106, *Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications*, September 2021. https://www.rfc-editor.org/rfc/rfc9106 — accessed 2026-12-07.
- RFC 7914, *The scrypt Password-Based Key Derivation Function*, August 2016. https://www.rfc-editor.org/rfc/rfc7914 — accessed 2026-12-07.
- OWASP, *Secrets Management Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
