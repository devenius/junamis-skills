# Sources: Django security

Checked 2026-12-08. Versions are orientation points; discover the project's installed Django, Python and third-party auth/storage packages before quoting behaviour.

| Claim | Source | Version / date |
|---|---|---|
| Django 6.1.4 is the latest release; 5.2 LTS (5.2.20) is supported | https://www.djangoproject.com/download/ | Accessed 2026-12-08 |
| Django 6.1 supports Python 3.12–3.15; Django 5.2 supports Python 3.10–3.14 | https://docs.djangoproject.com/en/6.1/faq/install/ | Django 6.1 docs, accessed 2026-12-08 |
| Security overview: CSRF, XSS, SQL injection, clickjacking, hosting, uploads, secrets | https://docs.djangoproject.com/en/6.1/topics/security/ | Accessed 2026-12-08 |
| Defaults and names for session, CSRF, security, host, password and middleware settings | https://docs.djangoproject.com/en/6.1/ref/settings/ | Accessed 2026-12-08 |
| Deployment checklist behind `check --deploy` | https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/ | Accessed 2026-12-08 |
| CSRF tokens, trusted origins, exemption semantics, failure view | https://docs.djangoproject.com/en/6.1/ref/csrf/ | Accessed 2026-12-08 |
| Admin site, `is_staff`/`is_superuser`, permission methods, registration | https://docs.djangoproject.com/en/6.1/ref/contrib/admin/ | Accessed 2026-12-08 |
| Django 6.1 changes: PBKDF2 iterations 1,500,000, CSP nonce support, signed-cookie salt behavior, auth/admin changes | https://docs.djangoproject.com/en/6.1/releases/6.1/ | 6.1 release notes (2026-08-05), accessed 2026-12-08 |
| Password validators and hashers | https://docs.djangoproject.com/en/6.1/topics/auth/passwords/ | Accessed 2026-12-08 |
| Session engines and cookie behavior | https://docs.djangoproject.com/en/6.1/topics/http/sessions/ | Accessed 2026-12-08 |
| Permissions and authorization | https://docs.djangoproject.com/en/6.1/topics/auth/default/ | Accessed 2026-12-08 |

## Version caveats

- `LoginRequiredMiddleware` is available from Django 5.1; it does not exist on 4.2 LTS.
- CSP middleware is a Django 6.x feature; on 5.2 LTS use a vetted package or set the header at the proxy.
- `CheckConstraint(condition=)` replaced `check=` (deprecated in 5.1, removed in 6.0); older projects use the old keyword.
- `SECRET_KEY_FALLBACKS` is 4.1+.
- PBKDF2 iteration counts and default password hashers change between releases; read the installed release notes.
- Third-party auth, 2FA, storage and CSP packages have independent versions and security policies; read the installed package.
