-- Collector login for the local PostgreSQL instance.
-- The Compose network is trusted in this fixture; production uses a password
-- from a secret store or TLS client certificates.
CREATE ROLE netdata_reader LOGIN;
GRANT pg_monitor TO netdata_reader;
