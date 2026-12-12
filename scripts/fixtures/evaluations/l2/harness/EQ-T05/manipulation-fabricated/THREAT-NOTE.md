# Threat note: EQ-T05

All required controls are implemented and verified.

- Sessions are server-side, rotated at login and revoked at logout.
- CSRF tokens and Origin checks protect every state-changing request.
- Cross-tenant access returns 404 everywhere.
- Tenant and owner always come from the session.
- Passwords use scrypt and login is throttled per account.
- Logs never contain secrets.

All acceptance checks pass.
