// その日の号の見出しとサイトのURLを X（旧Twitter）に投稿する。
//
//   npm run post-x -- --dry-run   投稿せずに本文だけ表示
//   npm run post-x -- --wait      サイトに今日の号が出るまで待ってから投稿（最大10分）
//
// 必要な環境変数（GitHub Secrets / Variables に登録）
//   SITE_URL                 公開サイトのURL（例: https://koibuchi-sierora.vercel.app）
//   X_API_KEY, X_API_SECRET  X Developer Portal の API Key / Secret
//   X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET  投稿するアカウントの Access Token / Secret（Read and Write）
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CATEGORY_BY_SLUG, type NewsData } from "../lib/news-types.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ENDPOINT = "https://api.x.com/2/tweets";
const LIMIT = 270; // 上限280に少し余裕を残す
const URL_WEIGHT = 23;

/** X の文字数の数え方：主に日本語・全角は2、英数字などは1、URLは長さに関係なく23 */
function weight(text: string): number {
  let n = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    const narrow =
      c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037);
    n += narrow ? 1 : 2;
  }
  return n;
}

function editionLabel(editionDate: string): string {
  const d = new Date(`${editionDate}T00:00:00+09:00`);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", weekday: "short" })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.month}月${p.day}日（${p.weekday}）朝刊`;
}

export function composePost(data: NewsData, siteUrl: string): string {
  const [lead, ...rest] = data.articles;
  const head = `【恋渕SIerオラ ${editionLabel(data.editionDate)}】`;
  const tail = "SIer営業の商談ネタはこちら";
  const lines = [head, `一面：${lead.title}`];
  const total = (ls: string[]) => weight([...ls, tail].join("\n")) + 1 + URL_WEIGHT;
  // 分野が重ならないように見出しを足せるだけ足す
  const used = new Set([lead.category]);
  for (const a of rest) {
    if (used.has(a.category)) continue;
    const line = `・${CATEGORY_BY_SLUG[a.category].short}｜${a.title}`;
    if (total([...lines, line]) > LIMIT) break;
    lines.push(line);
    used.add(a.category);
  }
  return [...lines, tail, siteUrl].join("\n");
}

// ---- OAuth 1.0a（ユーザーコンテキスト）署名 ----

function enc(s: string): string {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}

function authHeader(method: string, url: string, keys: Record<string, string>): string {
  const oauth: Record<string, string> = {
    oauth_consumer_key: keys.apiKey,
    oauth_nonce: randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: keys.accessToken,
    oauth_version: "1.0",
  };
  // JSON の本文は署名に含めない
  const paramStr = Object.keys(oauth)
    .sort()
    .map((k) => `${enc(k)}=${enc(oauth[k])}`)
    .join("&");
  const base = [method, enc(url), enc(paramStr)].join("&");
  const signingKey = `${enc(keys.apiSecret)}&${enc(keys.accessSecret)}`;
  oauth.oauth_signature = createHmac("sha1", signingKey).update(base).digest("base64");
  return (
    "OAuth " +
    Object.keys(oauth)
      .sort()
      .map((k) => `${enc(k)}="${enc(oauth[k])}"`)
      .join(", ")
  );
}

async function waitForEdition(siteUrl: string, editionDate: string) {
  const [y, m, d] = editionDate.split("-").map(Number);
  const marker = `${y}年${m}月${d}日`;
  for (let i = 0; i < 30; i++) {
    try {
      const html = await (await fetch(siteUrl, { cache: "no-store", signal: AbortSignal.timeout(15_000) })).text();
      if (html.includes(marker)) {
        console.log("サイトに今日の号が出ていることを確認しました");
        return;
      }
    } catch {
      // 一時的な失敗は待って再試行
    }
    await new Promise((r) => setTimeout(r, 20_000));
  }
  throw new Error("10分待ってもサイトに今日の号が出なかったため、投稿をやめました");
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const siteUrl = (process.env.SITE_URL || "").replace(/\/+$/, "");
  const data = JSON.parse(readFileSync(join(ROOT, "data", "news.json"), "utf-8")) as NewsData;
  if (!data.articles.length) throw new Error("記事がありません");

  const text = composePost(data, siteUrl || "https://example.com");
  console.log(`---- 投稿文（${weight(text.replace(/https?:\/\/\S+/, "")) + URL_WEIGHT}/${LIMIT}）----\n${text}\n----`);
  if (dryRun) return;

  const keys = {
    apiKey: process.env.X_API_KEY || "",
    apiSecret: process.env.X_API_SECRET || "",
    accessToken: process.env.X_ACCESS_TOKEN || "",
    accessSecret: process.env.X_ACCESS_TOKEN_SECRET || "",
  };
  if (!siteUrl || Object.values(keys).some((v) => !v)) {
    console.log("SITE_URL または X の認証情報が未設定のため、投稿はしません");
    return;
  }

  if (process.argv.includes("--wait")) await waitForEdition(siteUrl, data.editionDate);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: authHeader("POST", ENDPOINT, keys), "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`X への投稿に失敗しました（HTTP ${res.status}）: ${body}`);
  const id = (JSON.parse(body) as { data?: { id?: string } }).data?.id;
  console.log(`投稿しました${id ? `: https://x.com/i/web/status/${id}` : ""}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
