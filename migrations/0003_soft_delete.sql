ALTER TABLE albums ADD COLUMN deleted_at TEXT;
ALTER TABLE albums ADD COLUMN kept INTEGER NOT NULL DEFAULT 0;
ALTER TABLE groups ADD COLUMN deleted_at TEXT;
ALTER TABLE memberships ADD COLUMN left_at TEXT;

CREATE VIEW active_memberships AS
  SELECT m.* FROM memberships m JOIN groups g ON g.id = m.group_id
  WHERE m.left_at IS NULL AND g.deleted_at IS NULL;

CREATE TABLE admins (
  email TEXT PRIMARY KEY,
  added_by TEXT NOT NULL REFERENCES "user"("id"),
  created_at TEXT NOT NULL
);
