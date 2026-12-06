// data/news.json を読み、画面で使う形に整える。
// 日付はすべてデータの値から日本時間で組み立てる（ビルド時刻や現在時刻には依存しない）。
import raw from "@/data/news.json";
import { CATEGORIES, type Article, type CategorySlug, type NewsData } from "@/lib/news-types";

export const news = raw as unknown as NewsData;

/** 第1号の日付 */
const FIRST_ISSUE = "2026-12-06";
const TZ = "Asia/Tokyo";

function parts(d: Date, opts: Intl.DateTimeFormatOptions): Record<string, string> {
  return Object.fromEntries(
    new Intl.DateTimeFormat("ja-JP", { timeZone: TZ, ...opts }).formatToParts(d).map((p) => [p.type, p.value]),
  );
}

export function edition() {
  const d = new Date(`${news.editionDate}T00:00:00+09:00`);
  const p = parts(d, { year: "numeric", month: "numeric", day: "numeric", weekday: "long" });
  const year = Number(p.year);
  const issue = Math.round((Date.parse(news.editionDate) - Date.parse(FIRST_ISSUE)) / 86_400_000) + 1;
  return {
    year: p.year,
    reiwa: year - 2018,
    month: p.month,
    day: p.day,
    weekday: p.weekday, // 日曜日
    weekdayShort: p.weekday.slice(0, 1), // 日
    issue: Math.max(1, issue),
    label: `${p.year}年${p.month}月${p.day}日（${p.weekday.slice(0, 1)}） 朝刊`,
  };
}

/** 12/4 18:59 */
export function shortTime(iso: string): string {
  const p = parts(new Date(iso), { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${p.month}/${p.day} ${p.hour}:${p.minute}`;
}

/** 12月6日 07:02 */
export function longTime(iso: string): string {
  const p = parts(new Date(iso), { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${p.month}月${p.day}日 ${p.hour}:${p.minute}`;
}

/** 重要度→新しさの順（data/news.json もこの順で保存されている） */
export function byImportance(list: Article[]): Article[] {
  return [...list].sort((a, b) => b.importance - a.importance || Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function byRecency(list: Article[]): Article[] {
  return [...list].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function articlesIn(slug: CategorySlug): Article[] {
  return news.articles.filter((a) => a.category === slug);
}

export function countIn(slug: CategorySlug): number {
  return articlesIn(slug).length;
}

/** 今日の商談ネタ：トップ記事以外から、分野が重ならないように3本 */
export function talkPicks(n = 3): Article[] {
  const out: Article[] = [];
  for (const a of news.articles.slice(1)) {
    if (out.length >= n) break;
    if (a.talkLine && !out.some((o) => o.category === a.category)) out.push(a);
  }
  return out;
}

export function summaryLines(a: Article): string[] {
  return a.summary.filter((l) => l && l.trim());
}

export const SUMMARIZED_BY_LABEL: Record<Article["summarizedBy"], string> = {
  ai: "AI要約",
  editor: "編集部要約",
  extract: "RSS抜粋",
};

export function topOf(slug: CategorySlug): Article | undefined {
  return news.articles.find((a) => a.category === slug);
}

export { CATEGORIES };
