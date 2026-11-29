# memory roll

一眼やチェキで撮った写真を、身内だけで「手触りのあるアルバム」として共有するWebアプリ。機能の多さではなく、触ったときの体験とデザインで勝負する。スマホのブラウザで使う。

| 棚                                     | アルバム                                     | カメラ                                      | 並べる                                       |
| -------------------------------------- | -------------------------------------------- | ------------------------------------------- | -------------------------------------------- |
| ![棚](docs/images/manual/03-shelf.png) | ![アルバム](docs/images/manual/05-album.png) | ![カメラ](docs/images/manual/06-camera.png) | ![並べる](docs/images/manual/07-arrange.png) |

使い方は [docs/manual.md](docs/manual.md)。

## 特徴

- **棚に物が置いてある世界観**：アルバムは本、作りかけはチェキの束、アドレス帳は手帳として棚に並ぶ。触ると本が手前を向き、開き、閉じると棚の元の位置へ戻る
- **カメラから始まる作り方**：カメラの背面で写真を取り込み、レバーでプリントし、ページに差し込んで並べ、ことばを添える
- **物理的な動き**：ページめくり・表紙の開閉・扇に広がる作りかけは spring で動かす。`prefers-reduced-motion` にも対応する
- **非公開がデフォルト**：写真・アルバム・グループを返すすべての API が、リクエストごとに閲覧権限を確かめる。だれに何が見えるかは [docs/features.md](docs/features.md) の表を正とし、テストで守る
- **写真の撮影情報を残さない**：端末で JPEG に描き直し、サーバーでも撮影情報（EXIF・GPS など）の区画を取り除いてから保存する
- **親世代でも迷わない**：パスワードのないメールリンクのログインと、招待リンクからの参加

## 技術

| 分類       | 使っているもの                                        |
| ---------- | ----------------------------------------------------- |
| 画面       | Next.js（App Router）・React・TypeScript              |
| 動き・操作 | Motion・dnd-kit・react-easy-crop                      |
| 認証       | Better Auth（メールリンク）・Resend                   |
| 実行環境   | Cloudflare Workers（OpenNext）・D1（SQLite）・R2      |
| テスト     | Vitest（wrangler の platform proxy で D1・R2 を使う） |

設計の要点：

- 見た目のトークンは `src/styles/tokens.css`、動きのトークンは `src/lib/motion-tokens.ts`、上限や日数は `src/lib/limits.ts` に集め、値を直書きしない
- 権限の確認は SQL の条件に入れ、確認と本体を1回の問い合わせで行う
- 作りかけは端末（IndexedDB）にだけ保存し、サーバーには送らない
- 設計判断は [docs/decisions/](docs/decisions/) に ADR として残す

## 動かし方

```bash
npm install
cp .env.example .env.local   # 値を入れる（BETTER_AUTH_SECRET は openssl rand -base64 32 で作る）
npm run db:migrate:local     # ローカルの D1 にテーブルを作る
npm run dev
```

ブラウザで <http://127.0.0.1:3100> を開く。スマホサイズで見るのが基準。
`RESEND_API_KEY` が空のときは、ログインのリンクが dev サーバーのターミナルに出る。

```bash
npm test        # 権限の表・CRUD・API・保存期間のテスト
npm run lint
```

## ドキュメント

```text
docs/
├── manual.md        使い方（スマホの画面つき）
├── features.md      機能仕様。だれに何を見せるか、招待とログイン、写真、削除
├── flow.md          業務フロー
├── screens.md       画面 URL
├── api.md           API URL と権限
├── database.md      DB（D1 の表・R2 の写真・端末に保存するもの）
├── architecture.md  コードの構成と、画面・演出の組み立て
└── decisions/       設計判断の記録（ADR）
```
