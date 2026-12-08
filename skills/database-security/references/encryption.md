# Encryption and key custody

## When to load this reference

Load when choosing transport, at-rest or field-level encryption, explaining what a control protects, or defining key custody and rotation for database data, backups and replicas.

## Layer comparison

| Layer | Protects against | Does not protect against | Typical mechanism |
|---|---|---|---|
| Transport (TLS) | Network interception, on-path modification | Compromised endpoint, weak client verification | Server certificate, verified CA, client certificate or token auth |
| Storage/volume | Stolen disk, snapshot, decommissioned media | Compromised database role, SQL access, backups copied elsewhere | Cloud volume encryption, filesystem encryption |
| Engine tablespace/TDE | Offline data files and some backup paths | Authorized queries, memory, logs, exported data | InnoDB tablespace encryption; MongoDB encrypted storage engine; PostgreSQL via storage layer or extension |
| Application field-level | Column values read through any path, including backups | Metadata, indexes, access patterns, row existence | Envelope encryption with a KMS-held key |
| Tokenization | Storage of the sensitive value at all | Re-identification service compromise | Vault or token service mapping |

Layer them for defense in depth, but state the threat each layer covers. Do not claim "encrypted" without naming the layer and the key owner.

## Transport

- Require TLS for every client, including replication, poolers, migrations and operators.
- Verify the server certificate against a trusted CA; encryption without verification is vulnerable to interception.
- Enforce the protocol floor the engine supports; disable deprecated protocol versions.
- Authenticate the client too: certificate identity, SCRAM over TLS, IAM token or equivalent. A password sent over an unverified channel is exposed.
- Test the denial: a plaintext connection attempt must fail, not silently downgrade.

Version and provider note: available TLS versions, cipher configuration, certificate authentication and IAM integration differ by engine major and managed service. Confirm the deployed version before naming a setting.

## At-rest encryption

- Confirm whether the platform encrypts volumes and snapshots by default and who holds the key.
- Engine-level encryption (tablespace, storage engine) requires keyring or KMS configuration; a missing keyring usually means the feature is unavailable.
- PostgreSQL core has no built-in transparent data encryption; use encrypted storage, an encrypted filesystem, or an extension supported by the platform, and record which.
- SQLite encryption requires a licensed extension or an encrypted volume; the default file is plaintext.
- Backups, WAL/binlog/oplog archives, replicas and snapshots inherit production sensitivity and need equivalent encryption and access control.
- Key rotation must be planned: re-encrypt or rewrap without downtime, and keep old keys available for restore windows.

## Field-level encryption

Use when the threat model includes a compromised application role, over-broad analyst access, or a regulatory requirement that specific columns not be readable at rest by the database operator.

Design decisions:

1. **Scope.** Encrypt the smallest set of columns that satisfies the requirement. Encrypting everything breaks queries, indexes and operations for little gain.
2. **Granularity.** Per-row data keys wrapped by a KMS key (envelope encryption) limit blast radius and simplify rotation.
3. **Determinism.** Randomized encryption prevents equality search and range queries. If lookup is required, use a keyed deterministic token or a separate blind index, and document the leakage.
4. **Associated data.** Bind ciphertext to tenant and row identity where the library supports it, so a value cannot be moved between rows or tenants.
5. **Key custody.** Keys live in a KMS or secret manager, not in the database, the repository or the application config. The database role must not be able to read them.
6. **Rotation and deletion.** Support key versioning with a `kid`, re-encrypt lazily or in batches, and define crypto-shredding if deletion must be provable.
7. **Failure behavior.** Decide whether a KMS outage fails closed (no reads of encrypted columns) or degrades; do not fall back to plaintext.

Never invent a cryptographic construction. Use a reviewed library or the provider's field-encryption feature, and keep nonce and algorithm choices inside it.

## Key management checklist

- [ ] Every key has an owner, purpose, algorithm, version, location and rotation interval.
- [ ] Keys are separated by environment and, where required, by tenant.
- [ ] The database and backup roles cannot read key material.
- [ ] Rotation has an overlap path and a tested restore with the previous key.
- [ ] Access to keys is audited and alerted.
- [ ] Break-glass key access is time-bound and reviewed.
- [ ] Destruction policy matches retention and legal-hold requirements.

## Failure modes

| Failure | Consequence | Response |
|---|---|---|
| TLS without verification | Silent interception is possible | Enable CA verification, test with a wrong-host certificate |
| Volume encryption only | A compromised application role still reads everything | Add authorization and field encryption where the threat requires |
| Key stored beside the data | Encryption provides no protection | Move to KMS or secret manager, rotate |
| Lost key | Permanent data loss, including backups | Key custody, backup of key material under separate control, restore rehearsal |
| Rotation without overlap | Old rows or backups become unreadable | Keep prior key versions for the retention window |
| Encrypted column indexed naively | Index reveals values or queries fail | Use a token or blind index with documented leakage |

## Sources

- PostgreSQL 19, *Secure TCP/IP Connections with SSL*: https://www.postgresql.org/docs/19/ssl-tcp.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *InnoDB Data-at-Rest Encryption*: https://dev.mysql.com/doc/refman/8.4/en/innodb-data-encryption.html (accessed 2026-12-08).
- MongoDB documentation, *Encryption at Rest* and *Client-Side Field Level Encryption*: https://www.mongodb.com/docs/manual/core/security-encryption-at-rest/ (accessed 2026-12-08).
- SQLite documentation, *Encryption* and the SEE boundary: https://sqlite.org/see/doc/trunk/www/readme.wiki (accessed 2026-12-08).
- OWASP, *Cryptographic Storage Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html (accessed 2026-12-08).
- NIST, *SP 800-57 Part 1 Rev. 5*, key management: https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final (accessed 2026-12-08).
