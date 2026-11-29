INSERT OR IGNORE INTO "user" (id, name, email, emailVerified, createdAt, updatedAt) VALUES
  ('seed-u1', 'さくら', 'sakura@example.test', 1, '2026-10-01T09:00:00.000Z', '2026-10-01T09:00:00.000Z'),
  ('seed-u2', 'はると', 'haruto@example.test', 1, '2026-10-02T09:00:00.000Z', '2026-10-02T09:00:00.000Z'),
  ('seed-u3', 'みお', 'mio@example.test', 1, '2026-10-03T09:00:00.000Z', '2026-10-03T09:00:00.000Z'),
  ('seed-u4', 'そうた', 'sota@example.test', 1, '2026-10-04T09:00:00.000Z', '2026-10-04T09:00:00.000Z'),
  ('seed-u5', 'ゆい', 'yui@example.test', 1, '2026-10-05T09:00:00.000Z', '2026-10-05T09:00:00.000Z'),
  ('seed-u6', 'まだどこにも', 'nobody@example.test', 1, '2026-10-06T09:00:00.000Z', '2026-10-06T09:00:00.000Z');

INSERT OR IGNORE INTO groups (id, name, created_at, deleted_at) VALUES
  ('seed-g1', 'カメラ部', '2026-10-01T10:00:00.000Z', NULL),
  ('seed-g2', 'いとこ会', '2026-10-03T10:00:00.000Z', NULL),
  ('seed-g3', '消したグループ', '2026-10-04T10:00:00.000Z', '2026-11-20T10:00:00.000Z');

INSERT OR IGNORE INTO memberships (user_id, group_id, role, created_at, left_at) VALUES
  ('seed-u1', 'seed-g1', 'owner', '2026-10-01T10:00:00.000Z', NULL),
  ('seed-u2', 'seed-g1', 'member', '2026-10-02T10:00:00.000Z', NULL),
  ('seed-u3', 'seed-g1', 'member', '2026-10-03T10:00:00.000Z', NULL),
  ('seed-u5', 'seed-g1', 'member', '2026-10-05T10:00:00.000Z', '2026-11-25T10:00:00.000Z'),
  ('seed-u3', 'seed-g2', 'owner', '2026-10-03T10:00:00.000Z', NULL),
  ('seed-u4', 'seed-g2', 'member', '2026-10-04T10:00:00.000Z', NULL),
  ('seed-u4', 'seed-g3', 'owner', '2026-10-04T10:00:00.000Z', NULL);

INSERT OR IGNORE INTO invites (token_hash, group_id, created_by, expires_at) VALUES
  ('seed-invite-1', 'seed-g1', 'seed-u1', '2027-12-31T00:00:00.000Z'),
  ('seed-invite-2', 'seed-g1', 'seed-u2', '2027-12-31T00:00:00.000Z'),
  ('seed-invite-3', 'seed-g2', 'seed-u3', '2026-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO admins (email, added_by, created_at) VALUES
  ('haruto@example.test', 'seed-u1', '2026-11-01T10:00:00.000Z');
