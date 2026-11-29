# memory roll

一眼やチェキで撮った写真を、身内だけで「手触りのあるアルバム」として共有するWebアプリ（プロトタイプ段階）。

## 動かし方

```bash
npm install
cp .env.example .env.local   # 値を入れる（BETTER_AUTH_SECRET は openssl rand -base64 32 で作る）
npm run db:migrate:local     # ローカルの D1 にテーブルを作る
npm run dev
```

ブラウザで <http://127.0.0.1:3100> を開く。スマホサイズで見るのが基準。
`RESEND_API_KEY` が空のときは、ログインのリンクが dev サーバーのターミナルに出る。

## ドキュメント

```text
docs/
├── features.md      機能仕様。だれに何を見せるか、招待とログイン、写真、削除
├── flow.md          業務フロー
├── screens.md       画面 URL
├── api.md           API URL と権限
├── database.md      DB（D1 の表・R2 の写真・端末に保存するもの）
├── architecture.md  コードの構成と、画面・演出の組み立て
└── decisions/       設計判断の記録（ADR）
```
