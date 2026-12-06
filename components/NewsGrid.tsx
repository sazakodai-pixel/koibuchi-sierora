import type { Article } from "@/lib/news-types";
import { SUMMARIZED_BY_LABEL, summaryLines } from "@/lib/news";
import { ExtLink, Meta, Meter } from "./ArticleParts";

export function ArticleCard({ a, size = "normal" }: { a: Article; size?: "normal" | "large" }) {
  const large = size === "large";
  return (
    <article id={a.id} className="flex scroll-mt-16 flex-col px-4 py-3.5">
      <Meta a={a} meter={false} />
      <h3
        className={`headline mt-2 font-serif font-black leading-[1.38] text-white ${
          large ? "text-[22px] sm:text-[24px]" : "text-[18px] sm:text-[19px]"
        }`}
      >
        <ExtLink href={a.url}>{a.title}</ExtLink>
      </h3>
      <ol className="summary-list mt-2 space-y-1 text-[13.5px] leading-[1.65] text-paper/95">
        {summaryLines(a).map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ol>
      <p className="angle mt-2.5 px-2.5 py-2 text-[13px] leading-[1.65] text-paper">
        <span className="angle-label">着眼点</span>
        {a.salesAngle}
      </p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-2.5">
        <ExtLink href={a.url} className="ext min-w-0 truncate text-[11.5px] font-bold text-rose hover:text-white">
          元記事：{a.originalTitle}
        </ExtLink>
        <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold text-dim">
          <Meter value={a.importance} />
          {SUMMARIZED_BY_LABEL[a.summarizedBy]}
        </span>
      </div>
    </article>
  );
}

/** 罫線で区切った段組（スマホ1段・タブレット2段・PC3段。準トップは2段で大きめの見出し） */
export function NewsGrid({ items, variant = "normal" }: { items: Article[]; variant?: "normal" | "sub" }) {
  if (!items.length) return <p className="py-6 text-[14px] text-dim">本日の掲載記事はありません。</p>;
  const cols = variant === "sub" ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3";
  return (
    <div className={`grid-ruled grid grid-cols-1 ${cols}`}>
      {items.map((a) => (
        <ArticleCard key={a.id} a={a} size={variant === "sub" ? "large" : "normal"} />
      ))}
    </div>
  );
}

export function SectionHead({ title, note, id }: { title: string; note?: string; id?: string }) {
  return (
    <div id={id} className="section-head mt-6 scroll-mt-16">
      <h2 className="label text-[15px]">{title}</h2>
      {note && <p className="ml-auto self-center px-2 text-[11px] font-bold text-dim">{note}</p>}
    </div>
  );
}
