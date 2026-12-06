import Link from "next/link";
import { CATEGORIES, countIn, news, talkPicks } from "@/lib/news";
import { CATEGORY_BY_SLUG, type CategorySlug } from "@/lib/news-types";
import { CatTag } from "./ArticleParts";

type QuickGroup = { title: string; cats: CategorySlug[]; links: { label: string; href: string }[] };

// 一次情報へのクイックリンク（各社・各機関の公式ページ）
const QUICK: QuickGroup[] = [
  {
    title: "インフラ系",
    cats: ["infra", "security"],
    links: [
      { label: "AWS 最新情報", href: "https://aws.amazon.com/jp/new/" },
      { label: "Azure 更新情報", href: "https://azure.microsoft.com/ja-jp/updates/" },
      { label: "Google Cloud ブログ", href: "https://cloud.google.com/blog/ja" },
      { label: "IPA セキュリティ情報", href: "https://www.ipa.go.jp/security/security-alert/" },
      { label: "JPCERT/CC 注意喚起", href: "https://www.jpcert.or.jp/at/" },
    ],
  },
  {
    title: "アプリ系",
    cats: ["app", "ai"],
    links: [
      { label: "Microsoft 365 ロードマップ", href: "https://www.microsoft.com/ja-jp/microsoft-365/roadmap" },
      { label: "SAP ニュースセンター", href: "https://news.sap.com/japan/" },
      { label: "GitHub Changelog", href: "https://github.blog/changelog/" },
      { label: "Anthropic News", href: "https://www.anthropic.com/news" },
      { label: "OpenAI News", href: "https://openai.com/news/" },
    ],
  },
];

function SideHead({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="side-head flex items-baseline justify-between px-3 py-1.5">
      <h2 className="text-[15px]">{children}</h2>
      {note && <span className="text-[10px] font-bold tracking-normal text-white/85">{note}</span>}
    </div>
  );
}

export function Sidebar() {
  const ranking = news.articles.slice(0, 10);
  const talks = talkPicks(3);

  return (
    <aside className="space-y-6 pt-4" aria-label="サイドバー">
      {/* 注目トピック ランキング */}
      <section>
        <SideHead note="重要度・新着順">注目トピック ランキング</SideHead>
        <ol className="rule-soft-b">
          {ranking.map((a, i) => (
            <li key={a.id} className={`flex gap-3 rule-faint-b px-1 py-2 last:border-b-0 ${i < 3 ? "rank-top" : ""}`}>
              <span className={`rank-no w-7 shrink-0 text-right ${i < 3 ? "text-[30px]" : "text-[22px]"}`}>{i + 1}</span>
              <div className="min-w-0">
                <a href={`/#${a.id}`} className="headline font-serif text-[14px] font-bold leading-[1.45] text-white">
                  {a.title}
                </a>
                <p className="mt-1 flex items-center gap-2 text-[11px] text-dim">
                  <CatTag slug={a.category} />
                  {a.source}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-1.5 text-[10.5px] leading-snug text-dim">
          アクセス数ではなく、編集上の重要度と新しさで並べています。
        </p>
      </section>

      {/* 今日の商談ネタ一言 */}
      <section>
        <SideHead>今日の商談ネタ一言</SideHead>
        <div className="neon-box mt-2 bg-[#160a12]">
          {talks.map((a, i) => (
            <div key={a.id} className={`px-3.5 py-3 ${i > 0 ? "border-t border-dashed border-rose/50" : ""}`}>
              <p className="mb-1.5 flex items-center gap-2 text-[11px] font-black text-rose">
                <CatTag slug={a.category} />
                {CATEGORY_BY_SLUG[a.category].label}の話題
              </p>
              <p className={`talk-quote leading-[1.65] text-white ${i === 0 ? "text-[17px]" : "text-[15px]"}`}>{a.talkLine}</p>
              <a href={`/#${a.id}`} className="headline mt-1.5 inline-block text-[11.5px] font-bold text-dim hover:text-rose">
                ネタ元：{a.title}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* インフラ/アプリ別クイックリンク */}
      <section>
        <SideHead>インフラ／アプリ別クイックリンク</SideHead>
        <div className="grid grid-cols-2 border-b border-[var(--rule-soft)]">
          {QUICK.map((g, gi) => (
            <div key={g.title} className={`py-2.5 ${gi === 0 ? "border-r border-[var(--rule-soft)] pr-2.5" : "pl-2.5"}`}>
              <h3 className="mb-1.5 border-b border-rose pb-1 font-serif text-[15px] font-black text-white">{g.title}</h3>
              <ul className="mb-2 space-y-1">
                {g.cats.map((slug) => (
                  <li key={slug}>
                    <Link href={`/category/${slug}`} className="flex items-baseline justify-between gap-1 text-[12.5px] font-black text-rose hover:text-white">
                      <span className="truncate">{CATEGORY_BY_SLUG[slug].short}面</span>
                      <span className="tabular-nums text-[11px] text-dim">{countIn(slug)}本</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="space-y-1 border-t border-dashed border-[var(--rule-soft)] pt-1.5">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="ext block truncate text-[12px] text-paper/90 hover:text-rose">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-b border-[var(--rule-soft)] py-2 text-[12.5px]">
          <Link href="/category/industry" className="font-black text-rose hover:text-white">
            SIer・IT業界動向面
            <span className="ml-1.5 text-[11px] text-dim">{countIn("industry")}本</span>
          </Link>
          <a href="https://www.digital.go.jp/news" target="_blank" rel="noopener noreferrer" className="ext text-[12px] text-paper/90 hover:text-rose">
            デジタル庁 新着
          </a>
        </div>
      </section>

      <section className="rule-double pt-2 text-[11px] leading-relaxed text-dim">
        <p>
          全{CATEGORIES.length}分野：{CATEGORIES.map((c) => c.short).join("・")}
        </p>
      </section>
    </aside>
  );
}
