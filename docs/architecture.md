# 全体構成

対象：最初の公開版（Cloudflare Workers で公開中）。

画面 URL は [screens.md](screens.md)、API は [api.md](api.md)、DB は [database.md](database.md)。このファイルは、画面とコードの組み立てを説明する。

## 今あるもの

- 棚（`/`）から、カメラで写真を取り込んでプリント → 並べる → 言葉を添える → 送り先を選んで保存、の流れでアルバムを作る。棚の本を開くと、ページをめくって写真を現像して見られる
- ログインはメールリンク（Better Auth）。共有の単位はグループで、招待リンクで参加する（ADR 0006）。送り先は「みんな」か「えらんだ人」（ADR 0007）。棚のアドレス帳でグループと名前を管理する（ADR 0008）
- アルバムは D1、写真は R2 に保存する。新しく作っている途中のものだけは端末（IndexedDB）に保存する
- 幅 600px 以上は見開き、それ未満（スマホ）は1ページずつ表示する（ADR 0004）
- スキンはチェキ（スタンダード）風の1つだけ。柔らかい印象を基本にする（ADR 0002）。`public/dummy/` は見本のアルバムの画像

## アルバム画面

```text
components/album/
├── Album.tsx            アルバム画面の入口。開いているアルバム（stores/opened-album）からページ・題名・見返しの言葉を組み立て、
│                        めくり（FlipBook）と写真の拡大（DevelopLightbox）をつなぐ
├── FlipBook.tsx         めくりの本体：今の位置（anchor）、表示モード、めくり中のページ、角のボタン。閲覧・並べる・言葉・確認の4画面で共有
├── use-swipe-turn.ts    指の操作（スワイプ／タップの判定）
├── PageFace.tsx         1ページ分の見た目（台紙・ポケット4つ（2×2）／見返し）。見返しには題名・表紙の裏の言葉・送り主（from）を描く
├── Cheki.tsx            チェキ1枚。ChekiFace（枠・写真・一言）を縦／横で描き分ける
├── DividerCard.tsx      区切りの紙（章ラベル・見出し・期間）。ポケット1つ分に差す
├── FlipLeaf.tsx         めくっている1枚の紙。短冊（本数は flip.strips）を入れ子にして曲げる
├── flip-math.ts         短冊ごとの角度、ページの縁の位置、光の当たり方の計算
└── DevelopLightbox.tsx  ポケットから引き抜いて拡大し、現像する。閉じると逆の動きでポケットに戻す
lib/
├── album-types.ts       アルバム・ページ・棚の本の型（Page / PocketItem = Photo | Divider / ShelfAlbum）
├── sample-albums.ts     見本の写真とアルバム（dev だけ棚に出す。本番では空）
├── use-media-query.ts   画面幅の判定（サーバー描画時は null → 判定後に本を描く）
└── motion-tokens.ts     動きのトークン（spring・現像の時間とカーブ・短冊の数）
styles/
└── tokens.css           見た目のトークン（色・余白・影・角丸・書体・動きの時間）。スキンごとに上書きする
```

## データの流れ

```text
sample-albums.ts の samplePages[]（1ページ = ポケット4つ。中身は写真か区切りの紙）
   │  state: anchor = いま見ている右ページの番号
   │  見開き：s = ceil(anchor/2)、左 = pages[2s-1]、右 = pages[2s]（範囲外は見返し）
   │  1ページ：右 = pages[anchor] のみ
   ▼
Album ──▶ PageFace(左・見開きのみ) / PageFace(右)
   │
   ├─ スワイプ開始 → state: flip { leaf, dir } と MotionValue: progress(0→1)
   │     見開き：FlipLeaf の表 = pages[2*leaf]、裏 = pages[2*leaf+1]
   │     1ページ：表 = pages[leaf]、裏 = 無地の台紙。左端の綴じ目を軸に画面の外へ抜ける
   │     progress から短冊の角度・影・ツヤを計算する（React の再レンダリングは起きない）
   │     指を離す → 勢いと位置で「めくる／戻す」を決め、spring で落ち着かせる → anchor を更新
   │
   └─ タップ（8px 未満の移動）→ data-photo から写真を特定し、元の位置と大きさを記録
         → DevelopLightbox が元の位置から持ち上げて拡大し、現像演出を流す
```

## URL

一覧とログインの要否は [screens.md](screens.md)。

- 画面の URL（`routes`）と API の URL（`api`）は `lib/routes.ts` にまとめる。id はここでエンコードする。直接開いたときは `components/flow/gates.tsx` が保存済みアルバムを読み込み、ログインしていなければログインを促す。編集の URL は作った人だけが入れる
- 削除・プリント・取り込みは画面内の操作で、URL を持たない

## 棚とカメラ（`/` → `/albums/new/arrange`）

```text
components/
├── shelf/
│   ├── Shelf.tsx               棚の部屋（見出し・2段・棚板）。構成を並べるだけ
│   ├── ShelfAlbums.tsx         アルバムの段。全冊を背表紙向きに並べ、タップで開く演出を始める
│   │                           1段の冊数は画面幅から計算し（ホバーで右の本がよける余白も含む）、入りきらなければ段を足す
│   │                           鉢植えは一番下の段に置き、入りきらないときは後ろの本を次の段へ送る
│   ├── ShelfBook.tsx           棚の本（背表紙の面と、奥向きの表紙の面を持つ3Dの箱）。1回目のタップで表紙を手前に向け、2回目で開く
│   ├── AlbumOpening.tsx        本を開く演出。下に実際のアルバム画面を描き、本の位置を測って飛ばし、表紙を開いてから移動する
│   ├── AlbumClosing.tsx        本を閉じる演出。下に実際の棚を描き、表紙を閉じてから棚の元の位置へ飛ばし、移動する
│   ├── AlbumWithReturn.tsx     アルバム画面（`/albums/[id]`）。Album に「棚へ」と、作った人だけの「わたす人」「編集」と、閉じる演出を足したもの
│   ├── BookFlyer.tsx           開く・閉じるで共通の「飛ぶ本」。背表紙・表紙・表紙の裏（本物と同じ見返し）を持つ
│   ├── DraftFilms.tsx          上の段のチェキフィルム。作りかけが2つ以上なら1つの束にまとめ（メモと枚数の付箋つき）、触ると扇に広げる。選ぶと最後にいた画面から再開する。長押しでくずかごへ捨てられる
│   ├── AddressBook.tsx         上の段のアドレス帳（背に布テープを貼ったノート）。触ると画面の真ん中へ飛んで大きくなり、表紙が背を軸に一回りして裏表紙の後ろへ回り、Notebook（components/account）が見える。閉じるときは逆の順に戻る
│   ├── TrashBasket.tsx         床のくずかご。触ると TrashFloor（消したアルバム・グループが床に広がり、拾い上げて戻す）が開く
│   ├── use-drag-to-trash.ts    自分のアルバムの本を長押しすると持ち上がり（DragGhost）、くずかごの上で離すと消す。消したあとは TrashToast で取り消せる。もらったアルバムは長押しすると揺れて ShelfNotice で案内する
│   ├── ShelfNotice.tsx         棚の下に出る短い案内（stores/notice）。もらった本を捨てようとしたとき・作りかけがいっぱいのときに使う
│   ├── HangingPlant.tsx        鉢植え。つるの点の列から曲線と葉の位置を計算する
│   ├── ShelfCamera.tsx         カメラの状態の切り替え役（棚 → 背面を拡大 → 全画面 → プリント）
│   ├── use-imported-photos.ts  取り込んだ写真（追加・送り・縦横・一時URLの解放）
│   ├── dial.ts                 背面の操作部のどこを押したかを判定する
│   ├── PhotoPicker.tsx         液晶の中の表示
│   ├── FullscreenPicker.tsx    液晶を一様に拡大した全画面
│   └── PrintEject.tsx          チェキが取り出し口から出てくる動き
├── camera/                     カメラの見た目と回転（別の作業で作成）
└── arrange/                    プリントしたチェキのトレイ（並べる画面の仮）
lib/stores/
├── prints.ts                   プリントしたチェキの置き場（メモリのみ。画面をまたいで渡す）
├── notice.ts                   棚に出す短い案内の文（メモリのみ）
└── opened-album.ts             棚で開いたアルバム（メモリのみ）。アルバム画面は表紙の色とタイトルをここから読む
```

- カメラの背面の操作：▷ ボタンで写真を取り込む、丸い操作部の左右で写真を送る、上下で「たて／よこ」を切り替える、戻るボタンで直前の位置合わせ（全画面1回分）や「たて／よこ」の切り替えを取り消す、レバーでプリント
- 背面のボタンは、カメラ部品の印（`data-part`）で見分ける。カメラ部品の中は書き換えない
- 写真は「画像の形（`shape`）」と「プリントの向き（`orientation`）」を分けて持つ。液晶の枠は形、プリントは向きで決まる
- 取り込んだ写真は、プリントするまではブラウザの中だけで表示する。プリントすると作りかけ（IndexedDB）に入り、保存したときに初めてサーバーへ送る
- 本を開く演出：棚の背表紙 → 回りながら飛んで閉じた本（表紙が正面）→ 綴じ目を軸に表紙を開く → `/albums/[id]` へ移動
  - PC は閉じた本をアルバムの右ページの位置に置き、表紙の裏が左の見返しに重なる。スマホ（1ページ表示）も左に無地の台紙を描いておき、表紙の裏（無地）がそこに重なる。開き切っても左側は消えない
  - 演出の最後の画面と移動後の画面は同じ `Album` を同じ位置に描くので、切り替わりは見えない
  - 表紙の裏には本物と同じ見返し（PageFace）を描くので、開いたあとに左ページが切り替わらない
- 本を閉じる演出：表紙の裏を重ねる → 表紙を閉じる → 棚を出しながら本が背表紙向きで元の位置へ → `/` へ移動。見開きで閉じるときは、表紙の裏にいま開いている見開きの左ページを描くので、そのページのまま閉じる（開いている見開きは stores/opened-album が覚える）
  - 閉じる間は、本物のアルバム画面の左ページ・台紙・角の折り返しを隠す（`body` に一時的なクラスを付ける）

## アルバムづくりと保存

```text
lib/
├── stores/
│   ├── prints.ts               プリントした写真（取り込んだ写真すべて。カメラで縦横を決めたもの）
│   ├── arrange.ts              並び順（最大 limits.ts の ALBUM_CAPACITY）。章番号は並び順から計算
│   ├── words.ts                言葉（一言・章のタイトルとサブタイトル・アルバム名・表紙の裏の言葉）と色、編集中のアルバムID
│   └── draft.ts                作りかけ（新規と直しかけ）を IndexedDB に複数保存・復元する。棚のフィルム（DraftFilms）と「棚へ」（LeaveToShelf）が使う
├── edit-album.ts               保存済みアルバムを上の3つのストアに読み込む（編集の開始）
├── saved-album.ts              保存形式（SavedAlbum）と、閲覧用の Page[] への変換
├── server/
│   ├── album-storage.ts        保存の実体。アルバムの JSON は D1 の albums、写真は R2 の albums/<id>/。どの関数も閲覧権限を確かめる
│   ├── album-form.ts           受け取ったデータの検査（文字数・ID・JPEG のみ・大きさ）
│   ├── strip-jpeg-metadata.ts  保存前に JPEG から Exif・XMP・IPTC・コメントを取り除く（画質は変わらない）
│   ├── text.ts                 受け取った文字列を整える（前後の空白を落とし、上限で切る）
│   └── api-guard.ts            API の守り：状態を変える要求は同じオリジンだけ、ログインしていなければ 401。JSON の本文の読み取り（readJson）
└── clean-photo.ts              送信前に取り込んだ写真を JPEG に描き直す（撮影情報が消え、向きは画像に反映される）
components/
├── album/
│   └── FlipBook.tsx            めくりの本体。閲覧・並べる・言葉・確認の4画面で共有（並べる・言葉はスワイプ無効）
├── arrange/                    並べる（dnd-kit。持ったまま下の角で止めるとめくる。トレイのチェキ・区切りはタップでも末尾に入る）
├── write/                      言葉を添える（下から入力欄）
└── review/                     確認・完成（新規は POST、編集は PUT、削除は DELETE）→ AlbumClosing で棚へ戻る
app/api/albums/                 一覧・作成・更新・削除・写真の取得
```

- 状態はメモリ上のストア。作りかけ（新規と直しかけ）は stores/draft が端末に保存する（ADR 0007・0011・0012・0013・0014）。並べる・言葉・確かめるの3画面は共通の上部バー（components/flow/StepHeader：左に「棚へ」、右に前後のステップ）を使い、「棚へ」は保存するかを聞いてから棚に戻る。送り先も stores/words の `send` に入る

## ログインとグループ（ADR 0006）

```text
lib/
├── server/
│   ├── auth.ts          Better Auth（メールリンク）。D1 を直接渡す。currentUser() でログイン中の人を返す
│   ├── groups.ts        グループ・メンバー・招待リンク（トークンはハッシュで保存、期限は limits.ts の INVITE_DAYS）・抜ける・ゴミ箱
│   ├── addressees.ts    宛名と受け取りリンク（リンクは管理者だけが作る。トークンはハッシュで保存、一度だけ使える。グループにいる人は受け取れない）。受け取ると宛名のアルバムを album_recipients に移す
│   ├── admin.ts         管理者の判定（ADMIN_EMAILS と admins 表）と管理画面の中身・グループの宛名を使うかの切りかえ
│   ├── retention.ts     ゴミ箱に置く日数（limits.ts の RETENTION_DAYS）から、残す期限と消える日を出す
│   └── purge.ts         日数を過ぎたものを消す（定期実行から呼ぶ）
├── auth-client.ts       画面側の Better Auth（メールリンクの送信）
├── readable-photo.ts    取り込んだ写真をブラウザで読める形にする（読めない HEIC だけ、public/vendor/heic-to.js をその場で読み込んで JPEG に変える。Worker の容量に入れないため静的ファイルにしている）
├── limits.ts            アルバムの枚数・ことば・なまえ・グループ名・作りかけの上限、色、招待とゴミ箱の日数
└── stores/
    └── trash.ts         くずかごの中身と、戻す操作
app/
├── admin                管理画面（管理者以外は 404）
├── api/
│   ├── auth/
│   │   └── [...all]     Better Auth の入口
│   ├── me               自分と、入っているグループ
│   ├── groups/          グループを作る・招待リンクを作る（メンバーなら誰でも）
│   ├── invites/
│   │   └── [token]      招待リンクの確認（グループ名だけ返す）と参加
│   └── gifts/
│       └── [token]      受け取りリンクの確認（宛名とグループ名だけ返す）と受け取り
├── groups               アドレス帳（Notebook）を1ページで表示する
├── join/
│   └── [token]          招待状：ログイン → 参加
└── gift/
    └── [token]          とどけもの：ログイン → 受け取り（JoinGroup を共用）
components/
├── account/             ログイン・招待状（便箋の見た目）と、アドレス帳の中身（Notebook：じぶん・グループ・あたらしく）
│   └── MemberList.tsx   グループのメンバー一覧。名前で検索でき、開くとそのグループで「わたした」「とどいた」アルバムを出す（既存の API から組み立てる）
└── shelf/
    └── AddressBook.tsx  棚の上の段のアドレス帳。触ると Notebook が開く（ADR 0008）
migrations/              D1 のテーブル（Better Auth の user/session/account/verification と、groups/memberships/invites/albums/addressees）
```

- 閲覧の判定は `album-storage.ts` の `VISIBLE` にまとめている：グループのメンバーで、かつ「みんな宛て・作った本人・えらばれた人」のどれか（ADR 0007）。一覧・1件・写真のどれもこの判定を通す。条件の全体は [features.md](features.md) と [api.md](api.md)
- 削除はすぐには消さず、30日ゴミ箱に置く（ADR 0010）。所属は `active_memberships` ビューで判定する
- 新しく登録できるのは招待リンクか受け取りリンクから来た人だけ（`auth.ts` の `canReceiveLink`）
- 宛名は送り先の ID に `ad-` で混ぜる（`album-storage.ts` が `album_recipients` と `album_addressees` に分けて書く）。閲覧の判定 `VISIBLE` は宛名を見ないので、受け取るまでは送り主にしか見えない（ADR 0015）
- 送り先は確認画面の「完成」から出る `components/review/SendSheet.tsx` で選ぶ。`app/api/groups/[id]/members` は同じグループのメンバーだけが呼べる
- 棚は「みんなへ」「あなたと」の2つの棚に分ける（`ShelfAlbums.tsx`）
- わたす人の変更はアルバムの画面（作った人だけ）から `PATCH /api/albums/[id]/audience`。写真は送り直さない
- グループの管理 API：`PATCH /api/groups/[id]`（名前）、`GET・POST /api/groups/[id]/invites`、`DELETE …/invites/[inviteId]`、`DELETE …/members/[userId]`（外す・抜ける）

## 公開（Cloudflare）

```text
./
├── wrangler.jsonc       Worker・D1（DB）・R2（PHOTOS）・定期実行（triggers.crons）の設定。検証環境は env.staging
├── worker.ts            Worker の入口。fetch は OpenNext へ、scheduled は purgeExpired へ
├── open-next.config.ts  OpenNext の設定
├── cloudflare-env.d.ts  wrangler types で生成（npm run cf-typegen）
└── .env.local           ローカルの環境変数（Git 対象外。項目と説明は .env.example）
```

- `next dev` でも D1・R2 はローカル（`.wrangler/state`）で動く
- 環境は3つ。検証環境は本番と Worker・D1・R2・Secrets を分け、定期実行は持たない。Cloudflare Access で開ける人を絞る

| 環境            | Worker              | D1                  | R2                         |
| --------------- | ------------------- | ------------------- | -------------------------- |
| ローカル        | `next dev`          | `.wrangler/state`   | `.wrangler/state`          |
| 検証（staging） | memory-roll-staging | memory-roll-staging | memory-roll-photos-staging |
| 本番            | memory-roll         | memory-roll         | memory-roll-photos         |

- ローカルと検証では、画面の上端に環境の色の帯（`EnvBanner`）を出し、タブのタイトルの頭に `[LOCAL]`・`[STAGING]` を付ける。判定は `src/lib/app-env.ts`（検証は `npm run deploy:staging` のビルドで `NEXT_PUBLIC_APP_ENV=staging` を渡す）。本番では出ない
- 本番・検証の秘密情報は Cloudflare の Secrets に置く
- 開発サーバーは `127.0.0.1:3100` で起動する（同じネットワークの他の端末から開けないようにするため）

## めくりの仕組み（短冊方式、ADR 0001）

- ページを縦に短冊（本数は flip.strips）に分け、親子に入れ子にする。子の短冊は親の右端を軸に回る
- 短冊のすき間から下のページが透けないよう、紙の面を左右に 1px ずつ重ねている（`--seam`）
- 陰影は短冊の境目ごとに計算し、左右からのグラデーション2枚で補間して、境目で明るさが途切れないようにしている
- 画像の数を抑えるため、各短冊にはその範囲にかかる列のチェキだけを描画する
- 各短冊の「机に対する角度」を先に決め、親との差分を回転として渡す。めくり始めと終わりでは必ず平らになる
- 紙の曲げ方は表示モードで変える（`flip.shape`）
  - 見開き（hinge）：綴じ目を軸に回し、外側ほど先に起き上がる
  - 1ページ（fold）：右端から折り目が左へ移り、折り目より右が裏返って手前に重なる（電子書籍のページカール）。綴じ目が画面の左端にあるため、綴じ目で回すと紙が画面外へ縮むだけになるのを避けている
- 指の位置から、紙の縁がちょうど指の下に来るめくり具合を二分探索で逆算する（`progressForEdge`）
- `.page` に `isolation: isolate` を付け、ページ内の陰影レイヤーが隣の短冊との重なり部分で二重に描かれないようにしている
- 光源は左上で、アプリ全体で共通。短冊ごとの向きから、暗くする量とツヤの量を計算する
- 下のページに落ちる影は、短冊の角度から求めた「実際の縁の位置」に合わせて動かす

## チェキの縦・横（ADR 0003）

- `Photo.orientation` が `"portrait" | "landscape"`
- 横のチェキは、横長のカード（写真が左、余白が右、一言は縦書き）として描く。ポケットの中ではカードごと90°回して縦長の枠に収める
- 取り出すと、上に引き抜いてから中央へ移動し、横のものは回転を戻して横向きで見せる
- 取り出している間は、ポケットの中のチェキを非表示にする。閉じる動きが終わったら（`onExitComplete`）、また表示する

## 区切りの紙（ADR 0004）

- `PocketItem` は `Photo | Divider` で、`kind` で見分ける
- 区切りの紙は色紙（`--c-divider`）に章ラベル・手書きの見出し・期間を載せる。タップしても拡大しない

## 現像演出の仕組み（レイヤー方式、ADR 0001）

写真の上に4枚のレイヤーを重ね、`opacity` だけを動かす（GPU で処理でき、スマホでも軽い）。

1. 乳白の膜：最初に消える
2. 白飛び（color-dodge）：明るい部分ほど後から色が出る
3. 色かぶり（color）：最初は青緑寄り
4. 彩度なし（saturation）：最後に色が戻る

カーブは「ゆっくり始まり、最後にじわっと落ち着く」S字型で、全体は約3.2秒。

## 共通の部品

```text
lib/
├── stores/
│   └── create-store.ts  画面の状態の入れ物（get / set / subscribe / useValue）。lib/stores/ のストアはすべてこれで作る
├── album-types.ts       アルバム・ページ・棚の本の型
├── api-client.ts        画面から API を呼ぶ（失敗は null。JSON を送る sendJson）
├── days.ts              1日のミリ秒と残り日数（画面とサーバーの両方で使う）
├── draft-mode.ts        新しく作るか直すかのモード。URL・保存の送り方・文言をここから引く（ADR 0014）
├── fetch-blob.ts        写真の URL から中身を読む（読めなければ失敗にする）。切り抜き・送信前の描き直し・作りかけの保存で使う
├── use-modal.ts         シート・ダイアログの共通の振る舞い。開いている間は背景のスクロールを止め、Escape でいちばん上のものだけを閉じる
└── server/
    └── photo-keys.ts    R2 の写真のキー（albums/<アルバムID>/）と、アルバムの写真の削除
styles/
├── controls.module.css  ボタン（primary・ghost・soft・small・danger・dangerSolid）とホバー、入力欄（input）。各画面の CSS から composes で使う。削除の確定はくすんだ赤（dangerSolid・2段階の danger）
└── surfaces.module.css  紙・机の粒子、表紙のつや、画面の見出し、チェキの写真の窓、本を開く・閉じる演出の重なり、点線の区切り（dashedRule）
components/shelf/
└── ShelfSheet.tsx       棚から開くシート（くずかご）。背景・Esc・入り方の動き・閉じるボタン
```

- 同じ見た目・同じ処理を2か所に書かない。ボタンや紙の質感は上の共通ファイルを `composes` で使い、画面ごとの CSS には位置や大きさの差分だけ書く

## 棚の重なり順

棚の場面の中は「蔓 → 棚板 → 棚の上の物」の順に手前から並べ、操作に使うものは場面より必ず上に出す。値は `tokens.css` の `--z-*`。

- 棚の上の物（カメラ・本・アドレス帳・チェキの束・鉢）：z-index を付けない。棚板より前に DOM に置くので、棚板が下の端を隠す
- 棚板・くずかご：`--z-scene-board`。蔓：`--z-scene-vine`。表紙を向けた本：`--z-scene-lift`
- 操作の層（拡大したカメラ・液晶の全画面・「棚へ」の確認・アドレス帳・くずかごの床・トースト・引きずる本・本を開く／閉じる演出）：`--z-ui` 以上。場面の層の最大値より必ず大きくする
- 棚の場面の中の要素に、z-index のほかに重なりを閉じ込めるもの（`transform`・`filter`・`opacity` を持つ祖先）を足すと、操作の層がその中に閉じ込められる。足すときは操作の層をポータルで `body` に出す

## デザイントークン

- `styles/tokens.css`：共通の値（余白・影の3層・粒子ノイズ・現像の時間）と、`[data-skin]` ごとの色・角丸・書体
- `lib/motion-tokens.ts`：spring の値（ページが落ち着くとき・戻るとき・持ち上げるとき・置くとき）
- 手書きの書体は Klee One（ADR 0002）
  - 調べた結果：3書体ともJIS第1・第2水準の漢字はすべて入っている。Zen Kurenaido だけ全角の「～」がない

## カメラ（ハイブリッド版インスタントカメラ）

確認用ページは `/dev/camera`（`next dev` のときだけ開ける。本番は 404）。

```text
components/camera/
├── InstantCamera.tsx          外から使う唯一の部品。4面を CSS 3D の箱に組み、view（front/left/back/right）で回す
│                              screen に渡した要素を液晶に重ねる。onPrint はプリントレバーを引き切ったときに呼ぶ
├── camera-geometry.ts         本体の寸法と、各面の部品の位置・大きさ（SVG座標。1単位 = 0.1mm）
├── faces/
│   ├── Front.tsx              正面（レンズ・フラッシュ・シャッター・ミラー・電源・ロゴ）
│   ├── Back.tsx               背面（液晶まわり・ボタン・右端に見える側面部品・レバーの動き）と液晶のガラス
│   └── Side.tsx               側面（左：ダイヤル・シュー・ボタン・レバー／右：無地）
├── svg-parts.tsx              グラデーションなどの定義と、面をまたいで使う部品（外枠・レザー面・刻み）
└── instant-camera.module.css  3Dの箱の組み方、押したときの沈み込み
```

- 変えたいものごとの置き場所
  - 色：`styles/tokens.css` の `[data-camera="hybrid"]`（`--cam-*`）。SVG に色を直接書かない
  - 形・位置・大きさ：`camera-geometry.ts`。側面の部品は背面からも見えるので、両面が同じ値を参照する
  - 動き：`lib/motion-tokens.ts`（`cameraTurn`・`cameraLift`・`leverPull`）
- SVG の id は面ごとに `prefix` を付けて、同じページにカメラが何台あっても重ならないようにしている

## アクセシビリティ・端末への配慮

- `prefers-reduced-motion`：めくりはクロスフェード、現像は0.3秒のフェードに切り替える
- ←→ キーでめくれる。角の折り返しは、押せる範囲を 48px 四方にしている（スマホに不慣れな人でも押しやすいように）
- `touch-action: pan-y` にして、縦のスクロールはブラウザに任せ、横の操作だけを受け取る
- 共有ページを前提に、`robots: noindex` を指定済み

## まだやっていないこと

- 編集中の写真の追加、既存アルバムの編集中の内容の保存
- PC 幅でのレイアウトの調整
- 実機（iPhone / Android）での60fpsの確認
