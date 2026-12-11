-- 001_init: base schema for the tenant fixture.
-- Applied by check.sh through psql with ON_ERROR_STOP=1.
BEGIN;

CREATE TABLE schema_version (
  id integer PRIMARY KEY CHECK (id = 1),
  version integer NOT NULL
);
INSERT INTO schema_version (id, version) VALUES (1, 1);

CREATE TABLE tenants (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tenants_slug_key UNIQUE (slug),
  CONSTRAINT tenants_status_check CHECK (status IN ('active', 'suspended'))
);

CREATE TABLE memberships (
  tenant_id bigint NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
  user_id bigint NOT NULL,
  role text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, user_id),
  CONSTRAINT memberships_role_check CHECK (role IN ('owner', 'admin', 'member')),
  CONSTRAINT memberships_status_check CHECK (status IN ('active', 'invited', 'revoked'))
);

-- PostgreSQL does not index the referencing side of a foreign key.
CREATE INDEX memberships_tenant_status_idx ON memberships (tenant_id, status);

CREATE TABLE tenant_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id bigint NOT NULL REFERENCES tenants (id) ON DELETE CASCADE,
  status text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tenant_events_status_check CHECK (status IN ('pending', 'delivered', 'failed'))
);

CREATE INDEX tenant_events_tenant_status_idx ON tenant_events (tenant_id, status);

COMMIT;
