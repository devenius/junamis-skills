-- Least-privilege login used by the Netdata PostgreSQL collector.
-- The Compose fixture trusts the private network; production uses a password
-- from a secret store or TLS client certificates.
CREATE ROLE netdata_monitor LOGIN;
GRANT pg_monitor TO netdata_monitor;
