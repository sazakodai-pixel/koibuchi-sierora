// 主要ITメディアのRSSから最新記事を集め、分類・要約して data/news.json に保存する。
//
//   npm run fetch-news            ANTHROPIC_API_KEY があれば Claude で要約、無ければ簡易抽出
//   npm run fetch-news -- --ai    キーが環境変数に無くても Claude を使う（`ant auth login` 済みのローカル向け）
//   npm run fetch-news -- --no-ai 常に簡易抽出（APIを使わない）
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CATEGORIES, type Article, type NewsData } from "../lib/news-types.ts";
import { collectCandidates, isSameStory, type Candidate } from "./feeds.ts";
import { extractArticle, summarizeWithClaude } from "./summarize.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "data", "news.json");

const MAX_ARTICLES = 24;
const PER_CATEGORY_MIN = 3;
const PER_CATEGORY_MAX = 7;
const KEEP_PREVIOUS_DAYS = 4;

function jstDate(d = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(d);
}

/** AIに渡す候補を、分野の偏りが出ないように選ぶ */
function pickCandidates(cands: Candidate[], limit: number): Candidate[] {
  const now = Date.now();
  const score = (c: Candidate) => Math.min(c.relevance, 8) - (now - Date.parse(c.publishedAt)) / (24 * 3600_000);
  const sorted = [...cands].sort((a, b) => score(b) - score(a));
  const picked: Candidate[] = [];
  for (const cat of CATEGORIES) picked.push(...sorted.filter((c) => c.category === cat.slug).slice(0, 5));
  for (const c of sorted) if (picked.length < limit && !picked.includes(c)) picked.push(c);
  return picked.slice(0, limit);
}

/** 号に載せる記事を選ぶ：各分野から最低数を確保し、残りを重要度順で埋める（1分野に偏りすぎない） */
function selectEdition(all: Article[]): Article[] {
  const sorted = [...all].sort((a, b) => b.importance - a.importance || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  const chosen: Article[] = [];
  const count = (slug: string) => chosen.filter((a) => a.category === slug).length;
  for (const cat of CATEGORIES) chosen.push(...sorted.filter((a) => a.category === cat.slug).slice(0, PER_CATEGORY_MIN));
  for (const a of sorted) {
    if (chosen.length < MAX_ARTICLES && !chosen.includes(a) && count(a.category) < PER_CATEGORY_MAX) chosen.push(a);
  }
  for (const a of sorted) if (chosen.length < MAX_ARTICLES && !chosen.includes(a)) chosen.push(a);
  return chosen
    .slice(0, MAX_ARTICLES)
    .sort((a, b) => b.importance - a.importance || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

function loadPrevious(): Article[] {
  if (!existsSync(OUT)) return [];
  try {
    const prev = JSON.parse(readFileSync(OUT, "utf-8")) as NewsData;
    const cutoff = Date.now() - KEEP_PREVIOUS_DAYS * 24 * 3600_000;
    return (prev.articles ?? []).filter((a) => Date.parse(a.publishedAt) >= cutoff);
  } catch {
    return [];
  }
}

async function main() {
  const noAi = process.argv.includes("--no-ai");
  // --ai：環境変数のキーが無くても Claude を使う（ローカルで `ant auth login` 済みのとき）
  const useAi = !noAi && (!!process.env.ANTHROPIC_API_KEY || process.argv.includes("--ai"));

  console.log("RSSを取得しています…");
  let { candidates, sources } = await collectCandidates(72);
  if (candidates.length < 30) {
    console.log(`候補が${candidates.length}件と少ないため、5日前までさかのぼります`);
    ({ candidates, sources } = await collectCandidates(120));
  }
  console.log(`関連しそうな記事: ${candidates.length}件`);

  let fresh: Article[];
  if (useAi) {
    console.log("Claude で要約しています…");
    fresh = await summarizeWithClaude(pickCandidates(candidates, 40));
  } else {
    console.log(noAi ? "--no-ai のため簡易抽出で作ります" : "ANTHROPIC_API_KEY が無いため、RSS本文からの簡易抽出で作ります");
    fresh = pickCandidates(candidates.filter((c) => c.lang === "ja"), 30).map(extractArticle);
  }

  // 前の号の記事も数日分は残す。同じ出来事は要約の質が高い方（AI・編集部 > 簡易抽出）、同じなら新しく作った方を使う
  const RANK: Record<Article["summarizedBy"], number> = { ai: 2, editor: 2, extract: 1 };
  const asStory = (a: Article) => ({ title: a.originalTitle, text: a.summary.join(" ") });
  const merged = [...fresh];
  for (const p of loadPrevious()) {
    const i = merged.findIndex((a) => a.url === p.url || isSameStory(asStory(a), asStory(p)));
    if (i < 0) merged.push(p);
    else if (RANK[p.summarizedBy] > RANK[merged[i].summarizedBy]) merged[i] = p;
  }
  const articles = selectEdition(merged);
  if (articles.length < 5) {
    // 取得に失敗した日は前の号を残す（サイトが空にならないように）
    console.error(`記事が${articles.length}件しか集まらなかったため、data/news.json は更新しません`);
    process.exit(1);
  }

  const data: NewsData = { editionDate: jstDate(), generatedAt: new Date().toISOString(), sources, articles };
  writeFileSync(OUT, JSON.stringify(data, null, 2) + "\n", "utf-8");

  const byCat = CATEGORIES.map((c) => `${c.short} ${articles.filter((a) => a.category === c.slug).length}`).join(" / ");
  console.log(`保存しました: ${articles.length}件（${byCat}）`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
