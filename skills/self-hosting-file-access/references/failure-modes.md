# Filestash failure modes

Checked 2026-12-09. Diagnose by pillar: is this storage, authentication, authorisation or exposure?

## 1. Users see more than intended

Symptoms: one user's files appear in another's view; a share exposes the whole bucket.

1. Inspect `attribute_mapping`: does every user resolve to a distinct root?
2. Check for a fallback that maps a missing attribute to a shared root.
3. Check the storage credential: an admin key exposes everything regardless of the template.
4. Check authorisation rules: listing may be filtered while direct reads remain allowed.
5. Fix, then re-test with two accounts, not one.

## 2. A user escaped the root (path traversal)

Indicators: paths outside the expected tree, unexpected 200s for `../` variants, storage logs showing access to other prefixes.

1. Stop and preserve evidence (logs, config).
2. Rotate every connector credential the instance used.
3. Review storage access logs for what was read or written.
4. Normalise/validate the interpolated attribute and keep the chroot.
5. Add the hostile-value tests from [Isolation](isolation.md).

## 3. Admin console is exposed

1. Reach `/admin` from a second host without a session; it must be refused.
2. Set a strong admin password (or `ADMIN_PASSWORD` bcrypt hash) and restrict access by network or proxy.
3. Review connectors, identity and authorisation for changes made by anyone else.
4. Rotate secrets if the console was reachable.

## 4. Login loops or identity mismatch

- Proxy headers not passed, or passed but not trusted.
- OIDC redirect URI or cookie domain wrong; clock skew.
- LDAP bind/filter error or missing attribute.
- The user lands on the wrong backend because `related_backend` does not match a connection label.
- Debug with the log level raised and inspect the attributes the plugin returns.

## 5. Storage connection fails

- Endpoint/region wrong, TLS verification failing, or certificate missing.
- Credential expired or scoped too narrowly for the operation.
- SFTP host key changed or account locked.
- SMB version/domain mismatch.
- WebDAV redirect or token expired.
- Test with the same credential from a normal client to separate storage from Filestash.

## 6. Read-only is not enforced

- Only the UI hid the controls; the API still allows writes.
- The storage credential itself has write access and authorisation missed an operation.
- Fix both layers: deny the operation and use a read-only credential.

## 7. Upgrade broke behaviour

Because the project ships rolling `latest` with no semantic-version stream:

1. Note the bad digest and the previous digest.
2. Re-deploy the previous digest.
3. Re-run the isolation and exposure tests.
4. Read the vendor docs before re-upgrading.

Keep the previous digest recorded precisely because there is no version number to return to.

## 8. Data or configuration loss

- Back up `config.json` and the data volume.
- A restore can map users to the wrong storage if the config is old; verify mappings in a scratch instance before opening access.
- Do not restore over a running instance.

## Reporting

State the pillar, the exact test and result, what was rotated, and what remains unverified. Never call a share isolated because the UI showed one user's folder.
