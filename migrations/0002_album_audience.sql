ALTER TABLE albums ADD COLUMN audience TEXT NOT NULL DEFAULT 'group' CHECK (audience IN ('group', 'people'));

CREATE TABLE album_recipients (
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  PRIMARY KEY (album_id, user_id)
);
CREATE INDEX album_recipients_user ON album_recipients(user_id);
