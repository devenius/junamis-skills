-- 002_add_tenant: deliberately fails halfway to prove transactional DDL
-- rollback. It is a rehearsal of a bad migration: bump the version, add a
-- column and a table, write rows, then violate the memberships primary key.
-- psql stops on the error (ON_ERROR_STOP) and the open transaction is rolled
-- back when the session ends, so none of the statements above may survive.
BEGIN;

UPDATE schema_version SET version = 2 WHERE id = 1;

ALTER TABLE tenants ADD COLUMN plan text NOT NULL DEFAULT 'free';

CREATE TABLE tenant_settings (
  tenant_id bigint PRIMARY KEY REFERENCES tenants (id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'en'
);

INSERT INTO tenants (slug, name, status) VALUES ('acme', 'Acme', 'active');

INSERT INTO memberships (tenant_id, user_id, role, status)
SELECT id, 42, 'owner', 'active' FROM tenants WHERE slug = 'acme';

INSERT INTO tenant_settings (tenant_id) SELECT id FROM tenants WHERE slug = 'acme';

-- Deliberate conflict: the same (tenant_id, user_id) inserted twice.
INSERT INTO memberships (tenant_id, user_id, role, status)
SELECT id, 42, 'admin', 'active' FROM tenants WHERE slug = 'acme';

COMMIT;
