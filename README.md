# 恋渕SIerオラ

恋渕シャオラによるニュースサイト。東京に帰りたい。

SIer営業のための朝刊です。主要ITメディアのRSSから記事を集め、「インフラ・クラウド」「アプリ・モダナイゼーション」「生成AI・データ活用」「セキュリティ・ガバナンス」「SIer・IT業界動向」の5分野に分けて、3行要約と「SIer営業の着眼点」をつけて毎朝7時に更新します。

- Next.js（App Router）/ TypeScript / Tailwind CSS
- 記事データは `data/news.json` だけ（DB不要・全ページ静的生成）
- 要約は Claude（Anthropic API）。キーが無いときは RSS 本文からの簡易抽出に切り替わり、ビルドは通ります

## ローカルで動かす

Node.js 22.18 以上が必要です（スクリプトは Node がそのまま TypeScript を実行します）。

```powershell
npm install
npm run dev
```

http://localhost:3000 を開きます。最新ニュースに入れ替えるには:

```powershell
npm run fetch-news
```

| コマンド | 内容 |
| --- | --- |
| `npm run fetch-news` | `ANTHROPIC_API_KEY` があれば Claude で要約、無ければ簡易抽出 |
| `npm run fetch-news -- --ai` | 環境変数にキーが無くても Claude を使う（`ant auth login` 済みのとき） |
| `npm run fetch-news -- --no-ai` | API を使わず簡易抽出だけ |
| `npm run post-x -- --dry-run` | X に投稿する文面を表示だけする |
| `npm run build` | 本番ビルド |

Claude を使うときの認証は `ant auth login`（ブラウザでサインイン）か、環境変数 `ANTHROPIC_API_KEY` です。

## GitHub Actions + Vercel で全自動にする

`.github/workflows/daily-update.yml` が毎朝7:00（日本時間）に動き、ニュースを取得 → ビルド確認 → `data/news.json` をコミットして push します。push を受けて Vercel が再デプロイします。

1. **GitHub に push**：このフォルダを新しいリポジトリとして push します。
2. **Vercel に取り込む**：Vercel の「Add New → Project」でリポジトリを選び、そのまま Deploy（Next.js は自動判別）。Environment Variables に `SITE_URL`（例 `https://xxxx.vercel.app`）を入れておくと OGP の URL が正しくなります。
3. **Deploy Hook を作る（推奨）**：Vercel の Project → Settings → Git → Deploy Hooks で `main` 用のフックを作り、URL を控えます。ボットのコミットでは Vercel の自動デプロイが動かないことがあるため、こちらで確実に再デプロイします。
4. **GitHub に登録**：リポジトリの Settings → Secrets and variables → Actions
   - Secrets
     - `ANTHROPIC_API_KEY`（任意。無ければ簡易抽出で運用）
     - `VERCEL_DEPLOY_HOOK`（3で作ったURL）
   - Variables
     - `SITE_URL`（公開URL。X投稿に使う）
5. **書き込み権限**：Settings → Actions → General → Workflow permissions を「Read and write permissions」にします。
6. **動作確認**：Actions タブ → daily-update → Run workflow で手動実行し、コミットと Vercel のデプロイを確認します。

GitHub の定期実行は混雑時に数分〜数十分遅れることがあります。

### X への自動投稿（任意）

その日の一面と各分野の見出し、サイトのURLを投稿します。

1. X Developer Portal でアプリを作り、User authentication settings で権限を **Read and write** にしてから Access Token / Secret を発行します（権限を変えた後に発行し直さないと投稿できません）。X API のプランによっては投稿に料金や回数の制限があるので、Portal で確認してください。
2. GitHub の Secrets に `X_API_KEY` / `X_API_SECRET` / `X_ACCESS_TOKEN` / `X_ACCESS_TOKEN_SECRET` を登録します。
3. 毎朝自動で投稿するなら、Variables に `X_AUTO_POST` = `true` を追加します。手動実行のときは「更新後に X へ投稿する」にチェックすると投稿します。

投稿はサイトに今日の号が出たことを確認してから行います（最大10分待ちます）。

## ファイル構成

```
app/                     ページ（総合 / category/[slug]）とスタイル
components/              題字・タブ・速報・トップ記事・段組・サイドバー・フッター
lib/news-types.ts        カテゴリ定義と型（スクリプトと共用）
lib/news.ts              data/news.json の読み込みと日付の整形
scripts/feeds.ts         RSS の取得・自動分類・重複まとめ
scripts/summarize.ts     Claude による要約／簡易抽出
scripts/fetch-news.ts    上をまとめて data/news.json を書き出す
scripts/post-x.ts        X への投稿
data/news.json           掲載記事（毎朝更新）
```

情報源は `scripts/feeds.ts` の `FEEDS`、分類キーワードは `lib/news-types.ts` の `CATEGORIES` で変えられます。

## 注意

- 見出し・要約・着眼点は元記事の概要から作ったもので、AI による自動生成を含みます。正確な内容は元記事で確認してください。
- サイドバーの「注目トピック ランキング」はアクセス数ではなく、編集上の重要度と新しさの順です。
