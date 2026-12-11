-- Version 2: tenancy, membership and a tenant-scoped task index.
CREATE TABLE tenants (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    slug       TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
) STRICT;

CREATE TABLE memberships (
    user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    role      TEXT NOT NULL CHECK (role IN ('owner', 'member')),
    PRIMARY KEY (user_id, tenant_id)
) STRICT;

CREATE INDEX idx_memberships_tenant ON memberships(tenant_id);

-- Existing rows belong to one legacy tenant, and every existing user keeps
-- access to it. Backfilling through a rebuild is the only way to add a NOT NULL
-- foreign-key column to an existing SQLite table.
INSERT INTO tenants (name, slug, created_at)
VALUES ('Legacy', 'legacy', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'));

INSERT INTO memberships (user_id, tenant_id, role)
SELECT id, (SELECT id FROM tenants WHERE slug = 'legacy'), 'owner' FROM users;

CREATE TABLE tasks_v2 (
    id          INTEGER PRIMARY KEY,
    tenant_id   INTEGER NOT NULL REFERENCES tenants(id),
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'in_progress', 'done')),
    created_by  INTEGER NOT NULL REFERENCES users(id),
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
) STRICT;

INSERT INTO tasks_v2 (id, tenant_id, title, description, status, created_by, created_at, updated_at)
SELECT id,
       (SELECT id FROM tenants WHERE slug = 'legacy'),
       title, description, status, created_by, created_at, updated_at
FROM tasks;

DROP TABLE tasks;
ALTER TABLE tasks_v2 RENAME TO tasks;

CREATE INDEX idx_tasks_tenant_status ON tasks(tenant_id, status);
CREATE INDEX idx_tasks_tenant_created_by ON tasks(tenant_id, created_by);

PRAGMA user_version = 2;
