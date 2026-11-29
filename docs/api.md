# API URL

入口は `app/api/`、処理は `lib/server/`。見られる条件は [features.md の「見られる人」](features.md#見られる人最優先で守る)（コードは `lib/server/album-storage.ts` の `VISIBLE`、所属の判定はビュー `active_memberships`）。

すべて `requireUser`（ログインの確認と、GET 以外は同じ Origin からの送信かの確認）を通る。例外は認証そのもの（/api/auth/{認証のパス}）と、招待の確認（GET /api/invites/{招待トークン}）、受け取りリンクの確認（GET /api/gifts/{受け取りトークン}）だけ。

| URL                                                                  | method    | description                                                  | status code    |
| -------------------------------------------------------------------- | --------- | ------------------------------------------------------------ | -------------- |
| /api/auth/{認証のパス}                                               | GET・POST | 認証 API（メールリンクの送信・確認・ログアウト・名前の変更） | 200 OK         |
| /api/me                                                              | GET       | 自分とグループの取得 API                                     | 200 OK         |
| /api/albums                                                          | GET       | アルバム取得 API(見られるもの全件)                           | 200 OK         |
| /api/albums                                                          | POST      | アルバム登録 API(1 件・写真ごと)                             | 201 Created    |
| /api/albums/{アルバム ID}                                            | GET       | アルバム取得 API(1 件)                                       | 200 OK         |
| /api/albums/{アルバム ID}                                            | PUT       | アルバム更新 API(1 件・写真ごと)                             | 200 OK         |
| /api/albums/{アルバム ID}                                            | DELETE    | アルバム削除 API(1 件・くずかごへ)                           | 204 No Content |
| /api/albums/{アルバム ID}/audience                                   | PATCH     | わたす人の更新 API(1 件)                                     | 200 OK         |
| /api/albums/{アルバム ID}/photos/{ファイル名}                        | GET       | 写真取得 API(1 枚)                                           | 200 OK         |
| /api/albums/{アルバム ID}/restore                                    | POST      | アルバム復元 API(1 件・くずかごから)                         | 200 OK         |
| /api/albums/trash                                                    | GET       | くずかごのアルバム取得 API(全件)                             | 200 OK         |
| /api/groups                                                          | POST      | グループ登録 API(1 件)                                       | 201 Created    |
| /api/groups/{グループ ID}                                            | PATCH     | グループ名の更新 API(1 件)                                   | 200 OK         |
| /api/groups/{グループ ID}                                            | DELETE    | グループ削除 API(1 件・くずかごへ)                           | 204 No Content |
| /api/groups/{グループ ID}/restore                                    | POST      | グループ復元 API(1 件)                                       | 204 No Content |
| /api/groups/trash                                                    | GET       | くずかごのグループ取得 API(全件)                             | 200 OK         |
| /api/groups/{グループ ID}/members                                    | GET       | メンバー取得 API(全件)                                       | 200 OK         |
| /api/groups/{グループ ID}/members/{ユーザー ID}?albums={keep,delete} | DELETE    | メンバー削除 API(1 件・外す／抜ける)                         | 204 No Content |
| /api/groups/{グループ ID}/invites                                    | POST      | 招待リンク登録 API(1 件)                                     | 201 Created    |
| /api/groups/{グループ ID}/invites                                    | GET       | 招待リンク取得 API(有効なもの全件)                           | 200 OK         |
| /api/groups/{グループ ID}/invites/{招待 ID}                          | DELETE    | 招待リンク削除 API(1 件)                                     | 204 No Content |
| /api/invites/{招待トークン}                                          | GET       | 招待の確認 API(グループ名だけ)                               | 200 OK         |
| /api/invites/{招待トークン}                                          | POST      | グループ参加 API                                             | 200 OK         |
| /api/groups/{グループ ID}/addressees                                 | GET       | 宛名取得 API(全件)                                           | 200 OK         |
| /api/groups/{グループ ID}/addressees                                 | POST      | 宛名登録 API(1 件)                                           | 201 Created    |
| /api/groups/{グループ ID}/addressees/{宛名 ID}                       | DELETE    | 宛名削除 API(1 件)                                           | 204 No Content |
| /api/admin/groups/{グループ ID}                                      | PATCH     | 宛名を使うかの更新 API(1 件)                                 | 204 No Content |
| /api/admin/addressees/{宛名 ID}/link                                 | POST      | 受け取りリンク登録 API(1 件・作りなおし)                     | 201 Created    |
| /api/admin/addressees/{宛名 ID}/link                                 | DELETE    | 受け取りリンク削除 API(1 件)                                 | 204 No Content |
| /api/gifts/{受け取りトークン}                                        | GET       | 受け取りリンクの確認 API(宛名とグループ名だけ)               | 200 OK         |
| /api/gifts/{受け取りトークン}                                        | POST      | 受け取り API(グループ参加と、宛名のアルバムを自分宛てに)     | 200 OK         |
| /api/admin                                                           | GET       | 管理画面の中身の取得 API                                     | 200 OK         |
| /api/admin/admins                                                    | POST      | 管理者登録 API(1 件)                                         | 201 Created    |
| /api/admin/admins/{メールアドレス}                                   | DELETE    | 管理者削除 API(1 件)                                         | 204 No Content |

## 権限

| URL                                                  | method             | できる人                                                                                                            | それ以外      |
| ---------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------- | ------------- |
| /api/me                                              | GET                | ログインした人                                                                                                      | 401           |
| /api/albums                                          | GET                | ログインした人（見られるアルバムだけを返す）                                                                        | 401           |
| /api/albums                                          | POST               | そのグループのメンバー。受け取る人は全員同じグループのメンバーか宛名（宛名を使うグループだけ）で、自分以外、1〜50人 | 400・403      |
| /api/albums/{アルバム ID}、…/photos/{ファイル名}     | GET                | 見られる人（下の「見られる人」）                                                                                    | 401・404      |
| /api/albums/{アルバム ID}、…/audience                | PUT・DELETE・PATCH | 送り主（グループにいる）                                                                                            | 401・404      |
| /api/albums/trash、/api/albums/{アルバム ID}/restore | GET・POST          | 送り主（30日以内・グループにいる）                                                                                  | 401・404      |
| /api/groups                                          | POST               | ログインした人（作った人が作成者になる）                                                                            | 400・401      |
| /api/groups/{グループ ID}                            | PATCH・DELETE      | 作成者                                                                                                              | 401・403      |
| /api/groups/trash、/api/groups/{グループ ID}/restore | GET・POST          | 作成者（30日以内）                                                                                                  | 401・404      |
| /api/groups/{グループ ID}/members                    | GET                | メンバー（名前と役割だけ。メールは返さない）                                                                        | 401・404      |
| /api/groups/{グループ ID}/members/{ユーザー ID}      | DELETE             | 作成者は他の人を外せる。メンバーは自分が抜けられる（albums=keep か delete が必須）。作成者は外せない・抜けられない  | 400・403・409 |
| /api/groups/{グループ ID}/invites                    | POST               | メンバー                                                                                                            | 401・404      |
| /api/groups/{グループ ID}/invites、…/{招待 ID}       | GET・DELETE        | 作成者はすべて、メンバーは自分が発行したもの                                                                        | 401・404      |
| /api/invites/{招待トークン}                          | GET                | だれでも（グループ名だけ返す）                                                                                      | 404           |
| /api/invites/{招待トークン}                          | POST               | ログインした人                                                                                                      | 401・404      |
| /api/groups/{グループ ID}/addressees                 | GET・POST          | メンバー（宛名を使うグループだけ。トークンは返さない）                                                              | 400・401・404 |
| /api/groups/{グループ ID}/addressees/{宛名 ID}       | DELETE             | 作った人と作成者（宛名を使うグループだけ）                                                                          | 401・404      |
| /api/admin/groups/{グループ ID}                      | PATCH              | 管理者                                                                                                              | 400・401・404 |
| /api/admin/addressees/{宛名 ID}/link                 | POST・DELETE       | 管理者                                                                                                              | 401・404      |
| /api/gifts/{受け取りトークン}                        | GET                | だれでも（宛名とグループ名だけ返す）                                                                                | 404           |
| /api/gifts/{受け取りトークン}                        | POST               | ログインした人で、まだそのグループにいない人（一度だけ）                                                            | 401・404      |
| /api/admin、/api/admin/admins、…/{メールアドレス}    | GET・POST・DELETE  | 管理者（ADMIN_EMAILS か、管理画面で足した人）。ADMIN_EMAILS の人と自分自身は外せない                                | 401・404・409 |
