CREATE TABLE addressees (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id),
  name TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES "user"("id"),
  created_at TEXT NOT NULL,
  token_hash TEXT UNIQUE,
  expires_at TEXT
);
CREATE INDEX addressees_group ON addressees(group_id);

CREATE TABLE album_addressees (
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  addressee_id TEXT NOT NULL REFERENCES addressees(id) ON DELETE CASCADE,
  PRIMARY KEY (album_id, addressee_id)
);
CREATE INDEX album_addressees_addressee ON album_addressees(addressee_id);
