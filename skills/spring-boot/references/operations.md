# Operations

Use this reference for Actuator exposure, packaging, containers and deployment checks. Detailed metrics/tracing design belongs to `spring-boot-operations` and `observability*`.

## Actuator baseline

Add `spring-boot-starter-actuator`, then decide exposure deliberately.

- Only `health` is exposed over HTTP and JMX by default.
- `shutdown` is disabled by default and must be enabled and authorized explicitly.
- Default access is unrestricted except for `shutdown` and `heapdump`; use `management.endpoints.access.default=none` to switch to opt-in.
- `management.endpoints.web.exposure.include` lists exposed IDs; `exclude` wins over `include`.
- `management.endpoint.<id>.access` controls a single endpoint (`none`, `read-only`, `unrestricted`).
- `env`, `configprops` and `quartz` responses are sanitized by default; sanitization is not a substitute for access control.

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
  endpoint:
    health:
      access: read-only
```

Never expose `heapdump`, `env` or `shutdown` on a public interface. If Spring Security is present and no custom `SecurityFilterChain` exists, Boot secures actuator endpoints except `/health`; defining any chain backs that off, so you become responsible for the rules.

## Health and probes

- Separate liveness (is the process worth keeping?) from readiness (can it serve traffic?).
- A non-critical dependency in liveness turns a dependency outage into a restart loop.
- Health details are sensitive; do not show component details unauthenticated.
- Verify the actual probe paths in the deployed environment; defaults can differ by platform.

## Packaging

| Artifact | Command | Use |
|---|---|---|
| Executable jar | `./mvnw package` or `./gradlew bootJar` | Traditional VM or container |
| Layered jar | Boot plugin defaults | Efficient Docker layers |
| OCI image | `./mvnw spring-boot:build-image` / `./gradlew bootBuildImage` | Buildpacks, no Dockerfile |
| Native image | GraalVM 25+ and native build tools | Fast startup, higher build cost |

## Runtime checklist

- Record JDK at build and runtime; a mismatch shows up as `UnsupportedClassVersionError` or subtle behavior changes.
- Set container memory limits and let the JVM respect them (modern JVMs are container-aware).
- Keep configuration outside the image; mount or inject per environment.
- Enable graceful shutdown when the platform drains connections.
- Bound the web server threads and connection pools against the downstream limits.
- Verify the startup log: profile list, port, context path, health endpoints.
- For native images, verify reflection-dependent configuration and confirm the build actually ran.

## Deployment evidence

```bash
java -jar app.jar --spring.profiles.active=prod
curl -sS -i http://localhost:8080/actuator/health
docker run --rm -p 8080:8080 example/app:latest
```

Report what was started, with which profile and JDK, and what was not. A successful local run is not evidence for the production topology.

## Version notes

- Boot 4.2 supports Java 17–27 and GraalVM 25 for native images.
- Boot 3.5.x is out of open-source support (ended 2026-06-30) but has commercial support; do not present it as current.
- Spring Boot 4.0 open-source support ends 2026-12-31; 4.1 and 4.2 are the supported lines.
