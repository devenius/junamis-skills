# Login abuse, enumeration and support recovery

## When to load this reference

Load when login errors, timing or rate limits may reveal account existence; when credential stuffing, brute force or lockout abuse is reported; or when the support desk resets passwords or MFA. Do not load it for hash parameters or token design.

## Enumeration channels

Account existence leaks through more than the error message. Audit every channel:

| Channel | Leak | Control |
|---|---|---|
| Login response body | "No such user" vs "Wrong password" | One generic message and status for all credential failures |
| Registration | "Email already registered" | Neutral response plus an out-of-band notice to the address |
| Reset request | Different confirmation or timing | Always the same confirmation; send mail asynchronously |
| Response time | Unknown user skips hashing | Verify against a fixed dummy hash with comparable cost |
| Status code | 404 vs 401 vs 403 | Use one authentication-failure status where policy permits |
| Rate-limit message | Reveals that an account exists | Apply limits uniformly or make the message generic |
| MFA prompt | Only shown for existing accounts | Ask for the second factor in a way that does not confirm the account |
| Email/SMS delivery | Observable side channel | Avoid synchronous provider calls in the request path; document the residual |

Uniformity is not only the string. Align status code, headers, body shape, redirect and approximate timing. Measure p50 and p95 over many requests; constant-time comparison does not hide work skipped for an unknown user.

## Password policy and breached passwords

- Minimum 15 characters for a single-factor password, at least 8 when combined with a required second factor; maximum at least 64.
- Accept all printable ASCII and Unicode; count code points, normalize to NFC before hashing, and document the choice.
- Do not require composition classes or periodic rotation. Force a change only on evidence of compromise.
- Check the entire candidate password against a breach corpus at set and change time. The Pwned Passwords range API supports k-anonymity: send the first five hash characters and compare locally.
- Provide guidance rather than arbitrary rules; reject the specific weak value with a reason.
- Allow paste, autofill and password managers. Offer a reveal control where the product can do so safely.
- Do not impose knowledge-based questions or password hints visible to an unauthenticated party.

Breach checks are an online control only if they run at set/change. Running them at login adds latency and can leak the password to a third party.

## Rate limiting and lockout

Layer limits; no single counter is sufficient.

| Layer | Purpose | Notes |
|---|---|---|
| Per account | Stop targeted guessing | Count failures in a sliding window; do not permanently lock on a fixed count |
| Per source IP / subnet | Stop spraying from one origin | Shared NAT and mobile carriers need generous thresholds |
| Per credential pair | Stop replay of one known pair | Cheap and effective against stuffing lists |
| Global | Protect the service | Alert rather than block unless the volume is extreme |
| Per ASN or device signal | Catch distributed stuffing | Advisory input, not a hard identity decision |

Prefer progressive delay and risk-based challenges over hard lockout. Hard lockout is a denial-of-service tool: an attacker who knows a victim's address can lock the account repeatedly. If lockout is required by policy, make it temporary, notify the owner, and provide an unlock path that does not depend on the attacker.

Design rules:

- Store counters in a shared store when more than one instance handles logins.
- Key on normalized identifiers, but avoid unbounded cardinality from attacker-chosen usernames.
- Return a generic throttling response; do not confirm whether the account exists.
- Reset or decay counters after a successful authentication from a trusted context.
- Cap the cost of the limiter itself; a database write per attempt is a amplification vector.

## Credential stuffing and brute force

Signals worth collecting, as advisory inputs:

- Many accounts tried from one source, or one account from many sources.
- A high ratio of failures to successes, or a burst against a small set of common passwords.
- Logins from a new device, network or geography shortly after a breach disclosure.
- User-agent or header patterns inconsistent with the claimed client.

Controls:

- Breach-corpus check at registration and password change.
- Notify on new device or new factor, with a safe revocation link.
- Offer phishing-resistant factors (passkeys, hardware keys) and make them the default for privileged roles.
- Require step-up for sensitive operations rather than relying on a long-lived session.
- Feed confirmed abuse into a blocklist of credential pairs, not accounts; never block a victim permanently.
- Do not use impossible-travel alone to deny access; it misclassifies VPNs, carriers and travel.

## User notification

Notify the account owner, without secrets, when:

- A password, email address or MFA factor changes.
- A new device or location signs in, where the product supports it.
- Recovery codes are regenerated or exhausted.
- An account is locked, throttled for an extended period or recovered through support.

Notifications should name the event, the time, the affected factor or address (masked where appropriate), and a support path. They must not contain the reset token, a one-time code, a full session identifier or the password.

## Support-desk verification

Support recovery is the most common way around MFA. Define a procedure and audit it.

1. **Identify the request channel.** Use the account's verified contact channel or a callback to a number on file; do not trust caller ID or an inbound email alone.
2. **Verify identity with evidence the attacker is unlikely to hold.** A recent transaction reference, an invoice number, a registered device, or a video call with a document check. Knowledge of public data (name, address, birthday) is not sufficient.
3. **Require a second, independent check** for high-risk accounts or privileged roles; one agent should not be able to remove MFA alone.
4. **Record the evidence and the decision** in an audit log with the agent id, timestamp and factor affected.
5. **Notify the owner** on the original verified channel after the change.
6. **Never reveal** whether a factor is enrolled, a masked recovery code, or another user's account details.
7. **Escalate** suspected social engineering; do not argue with the requester or disclose the suspicion.

Agents should have the minimum tooling needed: reset a factor, revoke sessions, unlock an account. Bulk export, password viewing and impersonation are separate, reviewed capabilities.

## Metrics and alerting

Track bounded-cardinality counters:

- Login attempts and failures by reason (invalid credential, throttled, locked, MFA failed, unknown-user bucket).
- Reset requests, completions and failures by reason.
- MFA enrollment, challenge failures, recovery-code use and factor resets.
- Support resets by agent and factor, reviewed periodically.

Alert on a sudden change in failure ratio, a spike in reset requests for dormant accounts, or a cluster of support resets for one agent. Never label metrics with the email, phone, token or code.

## Review checklist

- [ ] Unknown user, wrong password and disabled account share body, status and approximate timing.
- [ ] Unknown users incur dummy hash work of comparable cost.
- [ ] Limits exist per account, per source and per credential pair, backed by a shared store.
- [ ] Lockout is temporary and does not let an attacker disable a victim indefinitely.
- [ ] Breach checking runs at set/change with k-anonymity.
- [ ] New-device and factor-change notifications are implemented without secrets.
- [ ] Support resets require verified identity, audit and owner notification.
- [ ] Alerting distinguishes targeted from distributed abuse.
- [ ] Negative tests cover the uniform response, timing, throttle and support path.

## Sources

- OWASP, *Credential Stuffing Prevention Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Authentication Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Forgot Password Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html — accessed 2026-12-07.
- NIST SP 800-63B-4, July 2025, §3.2.2 (rate limiting) and §4.2 (recovery). https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-07.
- Have I Been Pwned, *Pwned Passwords* API, living documentation. https://haveibeenpwned.com/API/v3#PwnedPasswords — accessed 2026-12-07.
