# NEKOMANEKI 公式サイト

www.nekomaneki.jp — UNPROLOGUE株式会社の招き猫ブランド「NEKOMANEKI」と「夢猫（YUMENEKO）」のサイト。
ビルド工程のない静的サイト（HTML / CSS / 素の JavaScript）。依存パッケージなし。

サイトを更新する人はプログラミング初心者のことが多い。説明は日本語で、専門用語を避けて短く書く。

## 構成

- `index.html` — トップ（ヒーロー動画 `#movie`、Concept、Size、Story、夢猫プロフィール `#product`、About、NEWS 5件）
- `news.html` — NEWS 一覧。NEWS を足すときは `index.html` と両方に入れる
- `about.html` / `shop.html` / `faq.html` / `contact.html` / `account.html` — 下層ページ
- `guide.html` — 夢猫ガイド（梅結びの意味、サイズと価格、シーン別の贈り方、夢猫が生まれたきっかけ）。AI 検索で多い質問に答えるページ。内容を変えたら下の `<time>` の更新日と JSON-LD の `dateModified` も直す
- `en.html` / `ko.html` / `zh.html` — 英語・韓国語・中国語（簡体字）のページ（海外・インバウンド向け）。`index.html` と同じ構成（動画・Concept・Size・Story・プロフィール・About。NEWS は日本語のみ）。トップを直したら3つも直す。`index.html` と `hreflang` で互いにつながっている。フッターの文言もその言語。価格・サイズ・会社情報を変えたら、3つとも直す。韓国語・中国語の書体（動画の上の文字も含む）は `styles.css` の `html:lang(ko)` / `html:lang(zh-Hans)` で指定している（Noto Serif KR / SC）
- ヘッダー右上の言語切り替え（`<details class="lang-switch">`）は全ページにある。ページを足すときはほかのページからコピーし、そのページの言語に `aria-current="true"` を付ける
- `styles.css` — 全ページ共通の CSS。文字色は `--text`（見出し）・`--text-sub`（本文）・`--muted`（小さなラベル・日付）。下層ページの `<h2 class="section-title">` は日本語の見出し（大きめ・太め）。英語の小さなラベルにするときは `section-title section-title--en`。スマホ向けの調整は末尾近くの `@media (max-width: 760px)` / `(max-width: 720px)`
- `script.js` — メニュー、表示アニメーション、Shopify Buy Button の読み込み
- AI チャット（画面右下の「質問する」。全ページの `script.js` の次に `<script src="chat-widget.js" defer></script>` がある。ページを足したらこの行も入れる）
  - `chat-widget.js` — チャットの窓。文言（4言語）はファイル上部の `TEXT`。見た目は `styles.css` 末尾の `.nm-chat`
  - `api/chat.js` — Vercel のサーバー側で Claude API（モデル `claude-opus-5-5`）を呼ぶ。答えの材料は `llms.txt` と `faq.html` の FAQ（JSON-LD）。内容を変えたいときはこの2つを直せばチャットにも反映される
  - 「購入したい」と言われたら、サイズ・数・名前・メールを聞き、お客さまが確認したら hello@unprologue.jp に「【夢猫 購入のご相談】」のメールを送る（返信するとお客さまに届く）。自動送信にはメール送信サービス Resend の鍵を Vercel の環境変数 `RESEND_API_KEY` に入れる。鍵がない間・送れなかったときは、注文内容入りの「メールで送る」ボタン（お客さまのメールアプリが開く）を出す
  - API の鍵は Vercel の環境変数 `ANTHROPIC_API_KEY`（持ち主のアカウントで設定）。**鍵をファイルやコミットに書かない**。鍵がない間は「いまはお答えできません」と表示される
  - `package.json` / `package-lock.json` / `vercel.json` はこのチャット用。`node_modules/` はコミットしない
- `shopify-config.js` — Shopify 接続設定（ストアドメイン、Storefront トークン、S/M/L の商品 ID、ログイン URL）。トークンと商品 ID が空の間は、サイズカードは「Coming soon」のまま
- `tokushoho.html` / `privacy.html` — 法律ページの下書き。【要確認】が残っていて `noindex`、どこからもリンクしていない
- ヘッダーとフッターは各 HTML に同じものが書かれている。直すときは全ページそろえる
- 日本語の改行: 文節で改行されるようにしている（「静かに開｜きます。」ではなく「静かに｜開きます。」）。Chrome / Edge は `styles.css` の `word-break: auto-phrase`、Safari / Firefox は `script.js` が `budoux-ja.js`（BudouX の辞書データ。手で編集しない）を読み込んで処理する
  - 日付・名前・サイズなど、途中で切れてほしくない部分は `<span class="nowrap">10/17〜10/31</span>` のように囲む
  - HTML の中で文の途中を改行しない（画面では余計なすき間になる）。文の区切りで行を分けたいときは `<br />` を使う
- AI 検索対策（AIO）用のファイル:
  - `llms.txt` — AI 向けのサイト要約（ブランド・夢猫・サイズと価格・会社情報）
  - `robots.txt` — AI のクローラーを含めて全ページの読み取りを許可。`sitemap.xml` はページ一覧
  - 各ページの `<script type="application/ld+json">` — 会社・ブランド・商品・FAQ などを AI や検索エンジンに伝えるデータ
  - 価格・サイズ・会社情報・FAQ を変えたら、ページ本文と一緒に `llms.txt` と JSON-LD も直す。ページを足したら `sitemap.xml` にも入れる
  - `6f456fde844c81e89de10c39ebef7d6f.txt` — IndexNow（Bing などに更新を知らせる仕組み）のキー。消さない。秘密の値ではない
  - `google90b765bfcb32047a.html` — Google Search Console の所有権確認ファイル。消すと Search Console が使えなくなる

## 本番への反映（重要）

GitHub `unprologue/nekomaneki` の `main` が本番だが、**プッシュしても Vercel の自動デプロイは動かない**（Vercel プロジェクトは agathatachiiri07-sketch さんの Hobby プラン。持ち主以外のコミットはデプロイされない）。

1. コミット・プッシュはユーザーに頼まれたときだけ行う
2. プッシュ後、Deploy Hook でデプロイする:
   ```bash
   curl -X POST "$(cat .git/vercel-deploy-hook)"
   ```
   フック URL は `.git/vercel-deploy-hook` に保存する（ユーザーから受け取る）。**公開リポジトリなので、URL をコミット・表示・資料に書かない**
3. 30秒〜1分後、本番に変更が出たか確認する（`curl "https://www.nekomaneki.jp/...?nc=$RANDOM"` で新しい内容を grep、`last-modified` ヘッダーの変化）
4. 見た目の変更は、本番をブラウザで PC（1280px）とスマホ（375px）の両方で確認する。横スクロールが出ていないか、読み込めない画像がないかも見る
5. ページを足したり内容を大きく変えたら、本番に出たあと IndexNow で Bing などに知らせる（`sitemap.xml` の全ページを送る。返事が 200 か 202 なら成功）:
   ```bash
   KEY=6f456fde844c81e89de10c39ebef7d6f
   URLS=$(grep -o '<loc>[^<]*' sitemap.xml | sed 's/<loc>//' | python3 -c 'import sys,json; print(json.dumps([l.strip() for l in sys.stdin]))')
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST https://api.indexnow.org/indexnow \
     -H 'Content-Type: application/json; charset=utf-8' \
     -d "{\"host\":\"www.nekomaneki.jp\",\"key\":\"$KEY\",\"keyLocation\":\"https://www.nekomaneki.jp/$KEY.txt\",\"urlList\":$URLS}"
   ```

Vercel の Deployments にある `cursor/…` ブランチの古いプレビューを Promote / Redeploy しないこと（別のサイトが本番に出る）。

## ローカル確認

```bash
python3 -m http.server 8123
```
http://localhost:8123/ で確認する。CSS がキャッシュされやすいので、確認時は再読み込みする。

## 注意

- クローン時の「paths have collided」警告は `NEKOMANEKI_ロゴ.jpg` が Unicode 正規化違いで2つ登録されているため。無視してよい
- Shopify ストアは `mp1vnh-e3.myshopify.com`。2026-10 時点で公開商品は会社猫（KAISHANEKO）だけで、夢猫は未登録。夢猫以外の商品をサイズカードにつながない
- 法律ページを公開するときは、【要確認】を埋める → `noindex` の行を消す → 全ページのフッター（`.footer-bottom`）に2ページへのリンクを戻す

## 残作業（2026-10-24 時点）

- 特商法ページの支払方法、プライバシーポリシーの確認と制定日（先方対応）
- 夢猫 S/M/L の Shopify 登録と Buy Button のトークン → `shopify-config.js` に設定し、カート〜支払い画面まで確認
- 11/1 以降、NEWS の Instagram キャンペーンを「終了」に変える

詳しい引き継ぎ資料: https://claude.ai/artifact/DobGn3mP9Kh861vRMLm8jk
