// RSS/Atom の取得と、記事候補への正規化・自動分類。
import { XMLParser } from "fast-xml-parser";
import { CATEGORIES, type CategorySlug } from "../lib/news-types.ts";

export type Feed = { name: string; url: string; lang: "ja" | "en" };

export const FEEDS: Feed[] = [
  { name: "ITmedia NEWS", url: "https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml", lang: "ja" },
  { name: "ITmedia エンタープライズ", url: "https://rss.itmedia.co.jp/rss/2.0/enterprise.xml", lang: "ja" },
  { name: "@IT", url: "https://rss.itmedia.co.jp/rss/2.0/ait.xml", lang: "ja" },
  { name: "Publickey", url: "https://www.publickey1.jp/atom.xml", lang: "ja" },
  { name: "ZDNET Japan", url: "http://feed.japan.zdnet.com/rss/index.rdf", lang: "ja" },
  { name: "クラウドWatch", url: "https://cloud.watch.impress.co.jp/data/rss/1.0/clw/feed.rdf", lang: "ja" },
  { name: "INTERNET Watch", url: "https://internet.watch.impress.co.jp/data/rss/1.0/iw/feed.rdf", lang: "ja" },
  { name: "日経クロステック", url: "https://xtech.nikkei.com/rss/xtech-it.rdf", lang: "ja" },
  { name: "Security NEXT", url: "https://www.security-next.com/feed", lang: "ja" },
  { name: "The Register", url: "https://www.theregister.com/headlines.atom", lang: "en" },
  { name: "TechCrunch Enterprise", url: "https://techcrunch.com/category/enterprise/feed/", lang: "en" },
];

export type Candidate = {
  id: string;
  title: string;
  description: string;
  url: string;
  source: string;
  lang: "ja" | "en";
  publishedAt: string;
  scores: Record<CategorySlug, number>;
  category: CategorySlug;
  relevance: number;
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  textNodeName: "#text",
});

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function cleanText(v: unknown): string {
  let s = typeof v === "string" ? v : v && typeof v === "object" && "#text" in v ? String((v as Record<string, unknown>)["#text"]) : v == null ? "" : String(v);
  s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]*>/g, " ");
  s = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
  return s.replace(/\s+/g, " ").trim();
}

function asArray<T>(v: T | T[] | undefined): T[] {
  return v == null ? [] : Array.isArray(v) ? v : [v];
}

function pickLink(v: unknown): string {
  if (typeof v === "string") return v.trim();
  for (const l of asArray(v as Record<string, string> | Record<string, string>[])) {
    if (l && typeof l === "object" && l["@_href"] && (!l["@_rel"] || l["@_rel"] === "alternate")) return l["@_href"].trim();
  }
  return "";
}

type RawItem = { title: string; url: string; description: string; date: string };

type XmlNode = Record<string, unknown>;

export function parseFeed(xml: string): RawItem[] {
  const doc = parser.parse(xml) as { rss?: { channel?: { item?: XmlNode | XmlNode[] } }; RDF?: { item?: XmlNode | XmlNode[] }; feed?: { entry?: XmlNode | XmlNode[] } };
  const items: XmlNode[] = doc.rss
    ? asArray(doc.rss.channel?.item)
    : doc.RDF
      ? asArray(doc.RDF.item)
      : doc.feed
        ? asArray(doc.feed.entry)
        : [];
  return items.map((it) => ({
    title: cleanText(it.title),
    url: pickLink(it.link) || cleanText(it.guid),
    description: cleanText(it.description ?? it.summary ?? it.encoded ?? it.content),
    date: cleanText(it.pubDate ?? it.date ?? it.published ?? it.updated),
  }));
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; KoibuchiSIerOraBot/1.0)" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

function hasKeyword(text: string, kw: string): boolean {
  if (/^[a-z0-9 .+&-]+$/.test(kw)) {
    // 英数字のキーワードは単語として一致したものだけ数える（"ai" が "mail" に当たらないように）
    const esc = kw.replace(/[.+&-]/g, (c) => "\\" + c);
    return new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`).test(text);
  }
  return text.includes(kw);
}

export function classify(title: string, description: string): { scores: Record<CategorySlug, number>; category: CategorySlug; relevance: number } {
  const t = title.toLowerCase();
  const d = description.toLowerCase();
  const scores = {} as Record<CategorySlug, number>;
  for (const c of CATEGORIES) {
    let s = 0;
    for (const kw of c.keywords) {
      if (hasKeyword(t, kw)) s += 2;
      else if (hasKeyword(d, kw)) s += 1;
    }
    scores[c.slug] = s;
  }
  const best = CATEGORIES.reduce((a, c) => (scores[c.slug] > scores[a.slug] ? c : a), CATEGORIES[0]);
  const relevance = Object.values(scores).reduce((a, b) => a + b, 0);
  return { scores, category: best.slug, relevance };
}

// ---- 同じ出来事を複数媒体が報じたものを1本にまとめるための判定 ----

function bigrams(s: string): Set<string> {
  const t = s.toLowerCase().replace(/[\s「」『』（）()、。・,.:：!?！？"'“”―\-–—|｜…]/g, "");
  const out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}

export function similarity(a: string, b: string): number {
  const x = bigrams(a);
  const y = bigrams(b);
  if (!x.size || !y.size) return 0;
  let inter = 0;
  for (const g of x) if (y.has(g)) inter++;
  return inter / (x.size + y.size - inter);
}

function quotedTerms(s: string): string[] {
  return [...s.matchAll(/[「『]([^」』]{6,})[」』]/g)].map((m) => m[1].toLowerCase());
}

/** タイトルがほぼ同じか、見出しの固有名（「」内）を共有し本文も似ていれば同じ出来事とみなす */
export function isSameStory(a: { title: string; text: string }, b: { title: string; text: string }): boolean {
  if (similarity(a.title, b.title) >= 0.45) return true;
  const fa = (a.title + " " + a.text).toLowerCase();
  const fb = (b.title + " " + b.text).toLowerCase();
  const shared = quotedTerms(a.title).some((q) => fb.includes(q)) || quotedTerms(b.title).some((q) => fa.includes(q));
  return shared && similarity(fa, fb) >= 0.2;
}

function idFor(url: string): string {
  let h = 0;
  for (let i = 0; i < url.length; i++) h = (Math.imul(31, h) + url.charCodeAt(i)) | 0;
  return "a" + (h >>> 0).toString(36);
}

export async function collectCandidates(maxAgeHours: number): Promise<{ candidates: Candidate[]; sources: { name: string; ok: boolean }[] }> {
  const now = Date.now();
  const sources: { name: string; ok: boolean }[] = [];
  const results = await Promise.all(
    FEEDS.map(async (f) => {
      try {
        const items = parseFeed(await fetchText(f.url));
        sources.push({ name: f.name, ok: true });
        console.log(`  ${f.name}: ${items.length}件`);
        return items.map((i) => ({ ...i, feed: f }));
      } catch (e) {
        sources.push({ name: f.name, ok: false });
        console.warn(`  ${f.name}: 取得失敗 (${(e as Error).message})`);
        return [];
      }
    }),
  );

  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  const out: Candidate[] = [];
  for (const it of results.flat()) {
    if (!it.title || !/^https?:\/\//.test(it.url)) continue;
    const t = Date.parse(it.date);
    if (!Number.isFinite(t) || now - t > maxAgeHours * 3600_000 || t - now > 3600_000) continue;
    const url = it.url.replace(/^http:\/\//, "https://");
    const tkey = it.title.replace(/\s/g, "").toLowerCase();
    if (seenUrl.has(url) || seenTitle.has(tkey)) continue;
    seenUrl.add(url);
    seenTitle.add(tkey);
    const cls = classify(it.title, it.description);
    if (cls.relevance === 0) continue;
    const story = { title: it.title, text: it.description };
    const dup = out.findIndex((o) => isSameStory(story, { title: o.title, text: o.description }));
    if (dup >= 0) {
      // 同じ出来事は、日本語で説明が長い方を残す
      const o = out[dup];
      const better = (it.feed.lang === "ja" ? 1000 : 0) + it.description.length > (o.lang === "ja" ? 1000 : 0) + o.description.length;
      if (!better) continue;
      out.splice(dup, 1);
    }
    out.push({
      id: idFor(url),
      title: it.title,
      description: it.description.slice(0, 600),
      url,
      source: it.feed.name,
      lang: it.feed.lang,
      publishedAt: new Date(t).toISOString(),
      ...cls,
    });
  }
  sources.sort((a, b) => FEEDS.findIndex((f) => f.name === a.name) - FEEDS.findIndex((f) => f.name === b.name));
  return { candidates: out, sources };
}
