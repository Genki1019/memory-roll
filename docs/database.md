# DB

保存先は3つ：表は D1、写真は R2、作りかけは端末（IndexedDB）。

## D1

テーブルの定義は `migrations/`。データベース名はどれも `memory-roll`（D1）。日時は Better Auth の表が `DATE`、それ以外は ISO 8601 の文字列（`TEXT`）。

UN（符号なし）・ZF（ゼロ埋め）・AI（自動採番）は SQLite にないので空。ID は推測できないランダム値をアプリで作る（グループ `gr-<UUID>`、アルバム `al-<UUID>`、宛名 `ad-<UUID>`、ユーザーは Better Auth）。

### ユーザー（Better Auth）

| type     | database name | table name              |
| -------- | ------------- | ----------------------- |
| logical  | memory-roll   | ユーザー（Better Auth） |
| physical | memory-roll   | user                    |

| logical        | physical      | type    | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| -------------- | ------------- | ------- | --- | --- | --- | --- | --- | --- | ------- |
| ID             | id            | TEXT    |     | o   | o   |     |     |     |         |
| 表示名         | name          | TEXT    |     | o   |     |     |     |     |         |
| メールアドレス | email         | TEXT    |     | o   |     | o   |     |     |         |
| メール確認済み | emailVerified | INTEGER |     | o   |     |     |     |     | 0       |
| 画像           | image         | TEXT    |     |     |     |     |     |     |         |
| 作成日時       | createdAt     | DATE    |     | o   |     |     |     |     |         |
| 更新日時       | updatedAt     | DATE    |     | o   |     |     |     |     |         |

### セッション（Better Auth）

| type     | database name | table name                |
| -------- | ------------- | ------------------------- |
| logical  | memory-roll   | セッション（Better Auth） |
| physical | memory-roll   | session                   |

| logical              | physical  | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| -------------------- | --------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| ID                   | id        | TEXT |     | o   | o   |     |     |     |         |
| 有効期限             | expiresAt | DATE |     | o   |     |     |     |     |         |
| トークン             | token     | TEXT |     | o   |     | o   |     |     |         |
| 作成日時             | createdAt | DATE |     | o   |     |     |     |     |         |
| 更新日時             | updatedAt | DATE |     | o   |     |     |     |     |         |
| IPアドレス           | ipAddress | TEXT |     |     |     |     |     |     |         |
| ユーザーエージェント | userAgent | TEXT |     |     |     |     |     |     |         |
| ユーザーID           | userId    | TEXT |     | o   |     |     |     |     |         |

- `userId` → `user.id`（ユーザーを消すと一緒に消える）。索引 `session_userId_idx`

### ログイン方法（Better Auth）

| type     | database name | table name                  |
| -------- | ------------- | --------------------------- |
| logical  | memory-roll   | ログイン方法（Better Auth） |
| physical | memory-roll   | account                     |

| logical                      | physical              | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ---------------------------- | --------------------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| ID                           | id                    | TEXT |     | o   | o   |     |     |     |         |
| アカウントID                 | accountId             | TEXT |     | o   |     |     |     |     |         |
| プロバイダーID               | providerId            | TEXT |     | o   |     |     |     |     |         |
| ユーザーID                   | userId                | TEXT |     | o   |     |     |     |     |         |
| アクセストークン             | accessToken           | TEXT |     |     |     |     |     |     |         |
| リフレッシュトークン         | refreshToken          | TEXT |     |     |     |     |     |     |         |
| IDトークン                   | idToken               | TEXT |     |     |     |     |     |     |         |
| アクセストークン有効期限     | accessTokenExpiresAt  | DATE |     |     |     |     |     |     |         |
| リフレッシュトークン有効期限 | refreshTokenExpiresAt | DATE |     |     |     |     |     |     |         |
| スコープ                     | scope                 | TEXT |     |     |     |     |     |     |         |
| パスワード                   | password              | TEXT |     |     |     |     |     |     |         |
| 作成日時                     | createdAt             | DATE |     | o   |     |     |     |     |         |
| 更新日時                     | updatedAt             | DATE |     | o   |     |     |     |     |         |

- `userId` → `user.id`（ユーザーを消すと一緒に消える）。索引 `account_userId_idx`。メールリンクだけなのでパスワードは使わない

### メールリンクのトークン（Better Auth）

| type     | database name | table name                            |
| -------- | ------------- | ------------------------------------- |
| logical  | memory-roll   | メールリンクのトークン（Better Auth） |
| physical | memory-roll   | verification                          |

| logical        | physical   | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| -------------- | ---------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| ID             | id         | TEXT |     | o   | o   |     |     |     |         |
| 識別子         | identifier | TEXT |     | o   |     |     |     |     |         |
| 値（ハッシュ） | value      | TEXT |     | o   |     |     |     |     |         |
| 有効期限       | expiresAt  | DATE |     | o   |     |     |     |     |         |
| 作成日時       | createdAt  | DATE |     | o   |     |     |     |     |         |
| 更新日時       | updatedAt  | DATE |     | o   |     |     |     |     |         |

- 索引 `verification_identifier_idx`

### グループ

| type     | database name | table name |
| -------- | ------------- | ---------- |
| logical  | memory-roll   | グループ   |
| physical | memory-roll   | groups     |

| logical    | physical   | type    | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ---------- | ---------- | ------- | --- | --- | --- | --- | --- | --- | ------- |
| グループID | id         | TEXT    |     | o   | o   |     |     |     |         |
| 名前       | name       | TEXT    |     | o   |     |     |     |     |         |
| 作成日時   | created_at | TEXT    |     | o   |     |     |     |     |         |
| 削除日時   | deleted_at | TEXT    |     |     |     |     |     |     |         |
| 宛名を使う | addressees | INTEGER |     | o   |     |     |     |     | 0       |

- `deleted_at` があればゴミ箱（30日後に中身ごと消す）
- `addressees = 1` のグループだけ宛名を使える。管理者が管理画面で切りかえる

### 所属

| type     | database name | table name  |
| -------- | ------------- | ----------- |
| logical  | memory-roll   | 所属        |
| physical | memory-roll   | memberships |

| logical    | physical   | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ---------- | ---------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| ユーザーID | user_id    | TEXT |     | o   | o   |     |     |     |         |
| グループID | group_id   | TEXT |     | o   | o   |     |     |     |         |
| 役割       | role       | TEXT |     | o   |     |     |     |     |         |
| 参加日時   | created_at | TEXT |     | o   |     |     |     |     |         |
| 抜けた日時 | left_at    | TEXT |     |     |     |     |     |     |         |

- 主キーは（`user_id`, `group_id`）。`role` は `owner`・`member` のどちらか。`user_id` → `user.id`（ユーザーを消すと一緒に消える）、`group_id` → `groups.id`。索引 `memberships_group`
- `left_at` があれば抜けた・外された（30日のあいだ残す）。権限の確認はビュー `active_memberships`（抜けておらず、グループもゴミ箱にない所属）を使う

### 招待リンク

| type     | database name | table name |
| -------- | ------------- | ---------- |
| logical  | memory-roll   | 招待リンク |
| physical | memory-roll   | invites    |

| logical            | physical   | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ------------------ | ---------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| トークンのハッシュ | token_hash | TEXT |     | o   | o   |     |     |     |         |
| グループID         | group_id   | TEXT |     | o   |     |     |     |     |         |
| 発行した人         | created_by | TEXT |     | o   |     |     |     |     |         |
| 有効期限           | expires_at | TEXT |     | o   |     |     |     |     |         |

- トークンは SHA-256 のハッシュだけ保存する。`group_id` → `groups.id`、`created_by` → `user.id`

### アルバム

| type     | database name | table name |
| -------- | ------------- | ---------- |
| logical  | memory-roll   | アルバム   |
| physical | memory-roll   | albums     |

| logical      | physical   | type    | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ------------ | ---------- | ------- | --- | --- | --- | --- | --- | --- | ------- |
| アルバムID   | id         | TEXT    |     | o   | o   |     |     |     |         |
| グループID   | group_id   | TEXT    |     | o   |     |     |     |     |         |
| 送り主       | owner_id   | TEXT    |     | o   |     |     |     |     |         |
| 作成日時     | created_at | TEXT    |     | o   |     |     |     |     |         |
| 本文（JSON） | body       | TEXT    |     | o   |     |     |     |     |         |
| わたす範囲   | audience   | TEXT    |     | o   |     |     |     |     | 'group' |
| 削除日時     | deleted_at | TEXT    |     |     |     |     |     |     |         |
| 残して抜けた | kept       | INTEGER |     | o   |     |     |     |     | 0       |

- `audience` は `group`（みんな）・`people`（選んだ人）のどちらか。`group_id` → `groups.id`、`owner_id` → `user.id`。索引（`group_id`, `created_at`）
- `deleted_at` があればゴミ箱。`kept = 1` は送り主が残して抜けたもの

### わたす相手

| type     | database name | table name       |
| -------- | ------------- | ---------------- |
| logical  | memory-roll   | わたす相手       |
| physical | memory-roll   | album_recipients |

| logical    | physical | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ---------- | -------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| アルバムID | album_id | TEXT |     | o   | o   |     |     |     |         |
| ユーザーID | user_id  | TEXT |     | o   | o   |     |     |     |         |

- 主キーは（`album_id`, `user_id`）。`audience = people` のときの相手。どちらも消すと一緒に消える。索引 `album_recipients_user`

### 宛名

| type     | database name | table name |
| -------- | ------------- | ---------- |
| logical  | memory-roll   | 宛名       |
| physical | memory-roll   | addressees |

| logical                            | physical   | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ---------------------------------- | ---------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| 宛名ID                             | id         | TEXT |     | o   | o   |     |     |     |         |
| グループID                         | group_id   | TEXT |     | o   |     |     |     |     |         |
| 名前                               | name       | TEXT |     | o   |     |     |     |     |         |
| 作った人                           | created_by | TEXT |     | o   |     |     |     |     |         |
| 作成日時                           | created_at | TEXT |     | o   |     |     |     |     |         |
| 受け取りリンクのトークンのハッシュ | token_hash | TEXT |     |     |     | o   |     |     |         |
| 受け取りリンクの有効期限           | expires_at | TEXT |     |     |     |     |     |     |         |

- `group_id` → `groups.id`、`created_by` → `user.id`。索引 `addressees_group`。受け取られると行ごと消える

### 宛名に送ったアルバム

| type     | database name | table name           |
| -------- | ------------- | -------------------- |
| logical  | memory-roll   | 宛名に送ったアルバム |
| physical | memory-roll   | album_addressees     |

| logical    | physical     | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| ---------- | ------------ | ---- | --- | --- | --- | --- | --- | --- | ------- |
| アルバムID | album_id     | TEXT |     | o   | o   |     |     |     |         |
| 宛名ID     | addressee_id | TEXT |     | o   | o   |     |     |     |         |

- 主キーは（`album_id`, `addressee_id`）。どちらも消すと一緒に消える。索引 `album_addressees_addressee`。受け取ると `album_recipients` に移る

### 管理者

| type     | database name | table name |
| -------- | ------------- | ---------- |
| logical  | memory-roll   | 管理者     |
| physical | memory-roll   | admins     |

| logical        | physical   | type | UN  | NN  | PK  | UQ  | ZF  | AI  | default |
| -------------- | ---------- | ---- | --- | --- | --- | --- | --- | --- | ------- |
| メールアドレス | email      | TEXT |     | o   | o   |     |     |     |         |
| 追加した人     | added_by   | TEXT |     | o   |     |     |     |     |         |
| 追加日時       | created_at | TEXT |     | o   |     |     |     |     |         |

- 管理画面から足した管理者。`ADMIN_EMAILS` の人はここに入れない。`added_by` → `user.id`

### 補足

- `albums.body` は `SavedAlbum`（`lib/saved-album.ts`）の JSON。題名・色・表紙の裏と最後の言葉・並び（写真と区切りの紙）を持つ。`audience`・`to`・`ownerName` は読むときに表から組み立てる
- D1 は外部キーの制約が有効（`PRAGMA foreign_keys = 1`）。`user` を消すと `session`・`account`・`memberships`・`album_recipients` も消える（`ON DELETE CASCADE`）。その人が作った `albums`・`invites` が残っていると、`user` は消せない

## R2（写真）

- キーは `albums/<アルバムID>/<写真ID>.jpg`。JPEG だけ
- 送る前に端末で描き直す（`lib/clean-photo.ts`：長辺の上限と画質を定義）。撮影情報が消え、大きさがそろう
- 保存前にサーバーで Exif・XMP・IPTC・コメントを取り除く（`lib/server/strip-jpeg-metadata.ts`）
- 上書き保存のときは、使われなくなった写真を消す
- アルバムやグループを消しても、写真は30日のあいだ残す（ゴミ箱から戻せるように）。30日たったものは、毎日 3:00（日本時間）の定期実行で消す

## 端末に保存するもの

| 何                                                   | 場所                                                                                                                                                                                        | 消えるとき                                                                               |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ログイン                                             | Cookie（Better Auth の既定。HttpOnly）。有効期間と延長の間隔は `lib/server/auth.ts` の `session`                                                                                            | ログアウト・期限切れ                                                                     |
| 作りかけ（新しいアルバム・既存のアルバムの直しかけ） | IndexedDB：DB `memory-roll`、ストア `draft`。キーは新規が `dr-<UUID>`、直しかけが `ed-<アルバムID>`。最後に開いたもののキーを `__current` に置く（`lib/stores/draft.ts`）。写真は Blob ごと | 保存して送ったとき・「保存しないで棚へ」・棚のフィルムをくずかごへ捨てたとき・ログアウト |
