# Kafka security: listeners, authentication, ACLs

## When to load this reference

Load when configuring or reviewing Kafka network security, authentication, authorization or encryption. Secret storage and identity-provider setup belong to `security-secrets` and `authentication`; this reference covers the Kafka-side enforcement.

## Layers

1. **Transport encryption:** TLS on every listener that crosses a trust boundary.
2. **Authentication:** who the client claims to be (mTLS, SASL/PLAIN over TLS, SCRAM, GSSAPI/Kerberos, OAUTHBEARER).
3. **Authorization:** what that principal may do, via an authorizer and ACLs.
4. **At-rest encryption:** disk or volume encryption, a platform concern Kafka does not provide itself.
5. **Metadata and JMX:** remote JMX is disabled by default and must be secured if enabled; admin tooling needs credentials too.

A cluster with TLS but no ACLs authenticates everyone and authorizes everyone with a valid certificate. Name which layer each finding belongs to.

## Listeners

- Separate internal, external and controller listeners; never expose the controller listener to clients.
- Each listener has a name, protocol, host and port, and a security protocol (`PLAINTEXT`, `SSL`, `SASL_PLAINTEXT`, `SASL_SSL`). Use `SASL_SSL` (or `SSL`) for client traffic in production.
- Advertised listeners must be reachable by clients; a common failure is a listener that works from the broker but not from another network.
- Controller listeners use their own security configuration; protect them like admin networks.

## Authentication

| Mechanism | Use when | Notes |
|---|---|---|
| mTLS (SSL) | You already run a certificate authority | Principal is derived from the certificate DN; configure `ssl.principal.mapping.rules` deliberately |
| SASL/SCRAM | Simple user/password over TLS | Credentials are stored in the cluster metadata; rotate and protect them |
| SASL/GSSAPI (Kerberos) | Existing Kerberos environment | Requires a keytab and correct `sasl.kerberos.service.name` |
| SASL/OAUTHBEARER | Token-based identity | In 4.4, brokers fail fast at startup if a JWKS endpoint is set without expected audience/issuer; `allow.unverified.*` defaults false and is insecure |

Never use `SASL_PLAINTEXT` or `PLAINTEXT` across an untrusted network.

## Authorization

On KRaft, Kafka's default authorizer is:

```properties
authorizer.class.name=org.apache.kafka.metadata.authorizer.StandardAuthorizer
```

Behavior to state explicitly:

- If no ACL matches a resource, access is denied except for super users. `allow.everyone.if.no.acl.found=true` changes that to allow, which is a development convenience, not a production default.
- Super users are configured with `super.users=User:Bob;User:Alice` (semicolon delimiter, principal type case-sensitive).

Resource types: topic, group, cluster, transactional ID, delegation token, user.

Common minimums:

- producer: topic `Write`; cluster `IdempotentWrite` for idempotent produce; `Write` on the transactional ID if transactions are used;
- consumer: topic `Read` and group `Read`; `Describe` for metadata and offset fetch;
- Connect: topic and group access for workers plus the connector's own source/sink resources;
- MirrorMaker: read on source, write/create on target, plus group and ACL replication as configured.

```bash
kafka-acls.sh --bootstrap-server "$B" --add \
  --allow-principal User:orders-producer --producer --topic orders.events
kafka-acls.sh --bootstrap-server "$B" --add \
  --allow-principal User:billing --consumer --topic orders.events --group billing-v1
kafka-acls.sh --bootstrap-server "$B" --list --topic orders.events
```

Prefer prefixed patterns over `*`. Review wildcard and super-user grants on a schedule.

## KRaft principal forwarding

Admin requests reach a broker and are forwarded to the controller inside an envelope. The controller authorizes the envelope with the broker principal and the inner request with the forwarded client principal. If you use a custom `principal.builder.class`, it must implement `KafkaPrincipalSerde` or KRaft forwarding fails. This is a subtle upgrade trap; check it before changing principals.

## Encryption in transit

- Prefer TLS 1.2/1.3 with modern ciphers; the exact defaults are version- and JVM-dependent, so state the installed configuration.
- Disable insecure protocols explicitly.
- Rotate certificates with overlap: trust the new CA before the old expires.
- Check both broker-to-client and broker-to-broker TLS (inter-broker security is a separate listener).
- Tiered storage and mirror traffic also carry data; secure them too.

## Multi-tenancy

- One principal per application, not per team, so revocation is scoped.
- Separate topics and groups per tenant; use prefixed ACLs.
- Quotas (`producer_byte_rate`, `consumer_byte_rate`, request percentage) limit noisy neighbors; they are not a security boundary by themselves.
- Consider separate clusters for strong isolation.

## Verification

- Connect with an allowed principal: produce, consume and commit succeed.
- Connect with a denied principal: expect `TopicAuthorizationException` or `GroupAuthorizationException`, not a timeout.
- Confirm no listener is `PLAINTEXT` on an untrusted interface.
- Confirm `allow.everyone.if.no.acl.found` is false in production.
- Confirm remote JMX is disabled or secured.
- Record which checks were run.

## Anti-patterns

- TLS without authorization.
- A wildcard ACL added to unblock a deploy and never removed.
- Sharing one principal across services.
- `allow.everyone.if.no.acl.found=true` in production.
- JMX exposed without authentication.
- Credentials in topic payloads or in client config committed to a repository.
