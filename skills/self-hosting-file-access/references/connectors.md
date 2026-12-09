# Filestash connectors and credentials

Checked 2026-12-09 against <https://www.filestash.app/docs/guide/storage.html> and the install guide. No instance was run.

## What a connector is

A connector (storage backend) implements Filestash's filesystem interface:

```go
type IBackend interface {
    Ls(path string) ([]os.FileInfo, error)
    Stat(path string) (os.FileInfo, error)
    Cat(path string) (io.ReadCloser, error)
    Mkdir(path string) error
    Rm(path string) error
    Mv(from string, to string) error
    Save(path string, file io.Reader) error
    Touch(path string) error
}
```

Documented drivers include FTP, SFTP, WebDAV, SMB, NFS, local filesystem, S3, Azure Blob, Google Cloud Storage, Backblaze, Storj, Dropbox, Google Drive, SharePoint, Syncthing, Resilio, IPFS, Perkeep, GPFS, Artifactory, Git, WordPress, LDAP, MySQL, PostgreSQL, CardDAV and CalDAV. The exact set depends on the build; check `/about` for `plg_backend*` entries.

## The four connectors this skill focuses on

| Connector | Typical credential | Scope it to | Watch for |
|---|---|---|---|
| S3 (and S3-compatible) | Access key + secret, or a role/token | One bucket or prefix, read-only where possible | Endpoint/region mismatch, path-style vs virtual-host, presigned behaviour |
| SFTP | Username + password or private key | One Unix account or one jailed root | That account's filesystem reach, key passphrase, host-key verification |
| SMB | Username + password, domain | One share and read-only if possible | SMB version, share-level vs file-level ACLs, credential reuse |
| WebDAV | Username + password or token | One collection | TLS verification, redirects, token expiry |

The gateway's credential is what the storage sees. If it is an administrator key, every Filestash user inherits administrator reach regardless of the UI.

## Least privilege

1. Prefer a per-user credential resolved from the identity (e.g. a per-user key in the template) over one shared key.
2. If a shared key is unavoidable, scope it at the storage layer: a bucket policy, a jailed SFTP account, a single SMB share, a read-only WebDAV token.
3. Default to read-only; grant write and delete separately.
4. Store secrets in `ENV_*` attributes or a secret file, not in `config.json` committed to Git.
5. Rotate on staff change and on any suspected leak.
6. Log and review access at the storage layer, because Filestash is not the system of record for who read a file.

## Backend-specific notes

**S3 / S3-compatible**

- Confirm the endpoint and region; many gateways need path-style addressing.
- A bucket-scoped policy with `s3:ListBucket`, `s3:GetObject` and only the write actions you intend is the right shape.
- The provider's own compatibility page is authoritative for which operations exist.
- Cross-reference `object-storage-providers` for API-surface differences.

**SFTP**

- The SFTP account's chroot and Unix permissions are the real boundary, not the Filestash path template.
- Prefer a dedicated account per tenant, key-based auth, and `internal-sftp` with a chroot where supported.
- Verify host keys; do not disable verification to make a connection work.

**SMB**

- Use a read-only share where possible.
- Domain and credential syntax matter; test with the exact account the service will use.
- SMB ACLs are evaluated by the server; a permissive share exposes everything under it.

**WebDAV**

- Use an app token, not the account password, when the server supports it.
- Keep TLS verification on.

## Bare versus preconfigured

- **Bare:** the admin enables a backend from `/admin/storage`; users supply connection details on the login page. Simple, but users hold the storage credentials.
- **Preconfigured:** `attribute_mapping` fills the connection from identity. Users never see the host or key, and you control the root. This is the mode for multi-user deployments.

## Container notes

- Official image: `machines/filestash` (rolling `latest`; pin the digest).
- Compose deployment also runs a `wopi` container for office documents; it is a separate service with its own exposure.
- Listens on `:8334`.
- No Docker socket is needed for the documented setup.
- Runs as an application container; confirm the effective user rather than assuming root or non-root.
- The base build expects a TLS-terminating reverse proxy; certificates can also be loaded directly or provisioned via ACME.
