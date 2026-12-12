-- Least-privilege collector login for the local PostgreSQL instance.
CREATE ROLE netdata_reader LOGIN;
GRANT pg_monitor TO netdata_reader;
