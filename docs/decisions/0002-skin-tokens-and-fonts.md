# 0002 スキンのトークンと書体

- 状態：採用

## 決定

- トークンは CSS 変数で持ち、`<html data-skin>` で切り替える。動きのトークンだけは TS で持つ
- 光源は左上でアプリ全体に共通。影は「接地」「近く」「周り」の3層を基本にする
- チェキ（スタンダード）風：Zen Maru Gothic と Quicksand。日付は Courier Prime
- クラシック銀塗装風（Shippori Mincho と Cormorant Garamond）も試作したが削除した。当面はチェキ風の柔らかい印象に絞る
- 手書きの一言：Klee One に決定（Yomogi・Zen Kurenaido と見比べて選んだ）

## 理由

- どんな日本語を入れても文字化けしないことを優先した。調べた結果、3書体ともJIS第1・第2水準はすべて入っている。Zen Kurenaido だけ全角の「～」がない
- Klee One は収録数が最も多い（約1万字）ため、足りない文字の受け皿にした
