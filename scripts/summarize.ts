// 記事候補から「見出し・3行要約・SIer営業の着眼点」を作る。
// ANTHROPIC_API_KEY があれば Claude で、無ければ RSS 本文からの簡易抽出で作る。
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CATEGORIES, CATEGORY_BY_SLUG, isCategorySlug, type Article, type CategorySlug } from "../lib/news-types.ts";
import type { Candidate } from "./feeds.ts";

const MODEL = "claude-opus-5-5";
const CHUNK = 20;

const ResultSchema = z.object({
  articles: z.array(
    z.object({
      id: z.string(),
      keep: z.boolean(),
      category: z.enum(CATEGORIES.map((c) => c.slug) as [CategorySlug, ...CategorySlug[]]),
      importance: z.number().int(),
      headline: z.string(),
      summary: z.array(z.string()),
      salesAngle: z.string(),
      talkLine: z.string(),
    }),
  ),
});

const SYSTEM = `あなたは経済紙の編集デスクで、読者は日本のSIer（システムインテグレーター）の営業担当者です。
読者は技術者ではありませんが、アプリからインフラまで幅広く顧客と会話し、商談のきっかけを探しています。
与えられた記事の情報（タイトルと概要）だけを根拠に書き、そこに無い事実・数字・社名を足さないでください。
文章は自分の言葉で書き、元記事の文をそのまま長く写さないでください。絵文字や記号の飾りは使いません。`;

const CATEGORY_GUIDE = CATEGORIES.map((c) => `- ${c.slug}: ${c.label}`).join("\n");

function prompt(items: Candidate[]): string {
  const list = items
    .map((c) => `[${c.id}] (${c.source} / ${c.publishedAt})\nタイトル: ${c.title}\n概要: ${c.description || "（なし）"}`)
    .join("\n\n");
  return `次の記事それぞれについて判定と原稿を作ってください。

# カテゴリ
${CATEGORY_GUIDE}

# 各項目の書き方
- keep: SIer営業が顧客との会話や提案に使える企業向けIT・ビジネスのニュースなら true。個人向け製品、ゲーム、芸能、単なる製品レビューなどは false
- importance: 1〜5。企業のIT投資・システム更改・セキュリティ対策の判断に影響が大きいほど高い
- headline: 新聞の見出し風に28字以内。体言止めや「〜へ」「〜か」を使い、記号の飾りは使わない
- summary: ちょうど3つ。各60字以内。1つ目に何が起きたか、2つ目に背景や具体的な中身、3つ目に影響や今後
- salesAngle: 1〜2文。どんな顧客（業種・規模・部門）に、何を聞く・何を提案するきっかけになるかを具体的に
- talkLine: 営業が顧客との雑談や商談の冒頭でそのまま言える一言（「」で囲む、60字以内）

# 記事
${list}`;
}

function fixSummary(lines: string[], fallback: string[]): [string, string, string] {
  const s = lines.map((l) => l.trim()).filter(Boolean).slice(0, 3);
  while (s.length < 3) s.push(s.length === 0 ? (fallback[0] ?? "") : "");
  return [s[0], s[1], s[2]];
}

export async function summarizeWithClaude(cands: Candidate[]): Promise<Article[]> {
  const client = new Anthropic();
  const out: Article[] = [];
  for (let i = 0; i < cands.length; i += CHUNK) {
    const chunk = cands.slice(i, i + CHUNK);
    try {
      const res = await client.beta.messages.parse({
        model: MODEL,
        max_tokens: 16000,
        system: SYSTEM,
        messages: [{ role: "user", content: prompt(chunk) }],
        output_config: { effort: "medium", format: betaZodOutputFormat(ResultSchema) },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
      if (res.stop_reason === "refusal" || !res.parsed_output) {
        console.warn(`  要約に失敗（${res.stop_reason}）。この${chunk.length}件は簡易抽出にします`);
        out.push(...chunk.map(extractArticle));
        continue;
      }
      const byId = new Map(chunk.map((c) => [c.id, c]));
      for (const r of res.parsed_output.articles) {
        const c = byId.get(r.id);
        if (!c || !r.keep) continue;
        out.push({
          id: c.id,
          title: r.headline.trim() || c.title,
          originalTitle: c.title,
          category: isCategorySlug(r.category) ? r.category : c.category,
          publishedAt: c.publishedAt,
          source: c.source,
          url: c.url,
          summary: fixSummary(r.summary, extractArticle(c).summary),
          salesAngle: r.salesAngle.trim(),
          talkLine: r.talkLine.trim(),
          importance: Math.min(5, Math.max(1, Math.round(r.importance))),
          summarizedBy: "ai",
        });
      }
      console.log(`  Claude で要約: ${i + 1}〜${i + chunk.length}件目（入力 ${res.usage.input_tokens} / 出力 ${res.usage.output_tokens} トークン）`);
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) throw new Error("ANTHROPIC_API_KEY が正しくありません");
      console.warn(`  APIエラーのため簡易抽出にします: ${(e as Error).message}`);
      out.push(...chunk.map(extractArticle));
    }
  }
  return out;
}

// ---- APIキーが無いときの簡易抽出 ----

const ANGLE: Record<CategorySlug, (kw: string) => string> = {
  infra: (kw) => `${kw}の動きは、顧客のサーバー・ネットワーク更改やクラウド移行の時期を聞くきっかけになる。保守期限と契約更新の時期を確認したい。`,
  app: (kw) => `${kw}の話題から、基幹・業務システムの刷新計画やSaaS移行の進み具合を聞ける。現行システムの保守期限とあわせて確認したい。`,
  ai: (kw) => `${kw}の事例は、生成AIを試したものの本番活用に進めていない顧客への切り口になる。対象業務とデータの整備状況を聞きたい。`,
  security: (kw) => `${kw}は、顧客の対策状況を点検してもらう材料になる。取引先経由のリスクや、インシデント時の連絡体制も話題にしやすい。`,
  industry: (kw) => `${kw}の動きは、顧客のIT予算や発注先選びの考え方を聞くきっかけになる。来期の投資計画の話につなげたい。`,
};

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？])\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4 && !/^(続きを読む|Read more)/i.test(s))
    .map((s) => (s.length > 92 ? s.slice(0, 90) + "…" : s));
}

function topKeyword(c: Candidate): string {
  const kws = CATEGORY_BY_SLUG[c.category].keywords;
  const t = c.title.toLowerCase();
  const hit = kws.find((k) => t.includes(k)) ?? kws.find((k) => c.description.toLowerCase().includes(k));
  if (!hit) return "今回のニュース";
  const i = (c.title + c.description).toLowerCase().indexOf(hit);
  return `「${(c.title + c.description).slice(i, i + hit.length)}」`;
}

export function extractArticle(c: Candidate): Article {
  const sents = splitSentences(c.description);
  // RSS の概要が短い記事は、行数が足りない分を空にする（画面では空行を出さない）
  const fallback = [sents[0] ?? c.title, "", ""];
  const kw = topKeyword(c);
  return {
    id: c.id,
    title: c.title,
    originalTitle: c.title,
    category: c.category,
    publishedAt: c.publishedAt,
    source: c.source,
    url: c.url,
    summary: fixSummary(sents, fallback),
    salesAngle: ANGLE[c.category](kw),
    talkLine: `「${c.title.length > 40 ? c.title.slice(0, 40) + "…" : c.title}というニュース、ご覧になりましたか」`,
    importance: Math.min(5, 1 + Math.floor(c.relevance / 2)),
    summarizedBy: "extract",
  };
}
