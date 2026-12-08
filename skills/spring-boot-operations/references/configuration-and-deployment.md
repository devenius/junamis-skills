# Configuration and deployment

## When to load this reference

Load when working with externalized configuration, profiles, validated `@ConfigurationProperties`, graceful shutdown, container images, JVM sizing or a deployment verification.

## Externalized configuration

- Sources, roughly in increasing precedence: `application.properties`/`yml`, profile-specific files, environment variables (relaxed binding), command-line arguments, `@ConfigurationProperties` bound at startup. `@TestPropertySource` and test slices override in tests. Confirm the exact order for the installed version.
- `spring.profiles.active` selects profiles; `spring.config.activate.on-profile` scopes a document. Profiles select environment, not hidden feature flags.
- Avoid `spring.config.import` surprises and implicit locations; list the actual config files the app reads.
- Secrets are injected at runtime (environment or a mounted file from a secret store), never committed. Use `security-secrets` for the lifecycle.

### Typed configuration

```java
@ConfigurationProperties(prefix = "app.payment")
@Validated
public record PaymentProperties(
        @NotBlank String gatewayUrl,
        @Positive Duration timeout,
        @Min(1) int maxRetries) {
}
```

- Register with `@EnableConfigurationProperties` or `@ConfigurationPropertiesScan`.
- Validate with `@Validated` and `jakarta.validation` so a missing or malformed value fails startup with a clear message.
- No silent defaults for security-relevant values (signing key, password, gateway URL). A default that "works" hides a misconfiguration.
- Bind `Duration` and `DataSize` with a unit suffix (`30s`, `10MB`) rather than a bare number.

## Graceful shutdown

- `server.shutdown=graceful` stops accepting new requests and lets in-flight ones finish (for the supported embedded servers).
- `spring.lifecycle.timeout-per-shutdown-phase` bounds the wait; align it with the platform's termination grace period minus pre-stop time.
- Order matters: readiness must flip to refusing traffic before the process starts terminating, or a load balancer keeps sending requests into the drain window. Use a pre-stop hook or the platform's deregistration delay.
- Background consumers need their own drain: stop polling, finish in-flight messages, then close. A graceful HTTP shutdown does not stop a `@Scheduled` job or a listener mid-message.
- Immediate shutdown is acceptable only for stateless, fast, idempotent work.

## Containers

- Prefer layered jars (for cache-friendly image layers) or Cloud Native Buildpacks (`spring-boot:build-image`). A hand-written Dockerfile must still produce the same executable jar.
- Run as a non-root user, pin the base image digest or a specific tag, and set a read-only filesystem with an explicit writable temp dir where possible.
- JVM in a container: the JVM is container-aware on modern JDKs, but size the heap with `-XX:MaxRAMPercentage` and leave headroom for metaspace, thread stacks, direct buffers and the OS. Being killed by the cgroup OOM killer looks like a crash, not a heap error.
- `JAVA_TOOL_OPTIONS` and `JDK_JAVA_OPTIONS` are injected into the process: treat them as configuration with precedence and document them.
- Health check the container with the readiness endpoint, not the port alone, and keep the probe timeout shorter than the interval.

## Native image notes

- GraalVM native images shift cost from startup to build and constrain reflection, resources and dynamic proxies. Verify the AOT hints or the framework's generated hints rather than assuming a library works.
- Check the required GraalVM version for the installed Spring Boot (4.2.0 documents GraalVM 25+). Native is a deployment choice with different diagnostics, not a drop-in.

## Deployment check

1. Build the artifact reproducibly and record the JDK and Boot versions.
2. Start with a missing required config key and confirm a fast, clear failure.
3. Start with the real config and confirm readiness after startup.
4. Send traffic, deploy a new instance, and confirm no 5xx during the old instance's drain.
5. Confirm metrics and traces from the new instance arrive before declaring success.
6. Roll back and confirm the previous artifact still serves.
