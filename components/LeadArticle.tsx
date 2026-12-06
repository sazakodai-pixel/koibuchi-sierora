import type { Article } from "@/lib/news-types";
import { SUMMARIZED_BY_LABEL, summaryLines } from "@/lib/news";
import { ExtLink, Meta } from "./ArticleParts";

/** トップ記事：大見出し・リード（3行要約）・営業の着眼点ボックス */
export function LeadArticle({ a, kicker = "トップ記事" }: { a: Article; kicker?: string }) {
  return (
    <article id={a.id} className="scroll-mt-16 pb-5 pt-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="bg-white px-2 text-[12px] font-black leading-[20px] tracking-widest text-pink">{kicker}</span>
        <Meta a={a} />
        <span className="text-[11px] font-bold text-dim">{SUMMARIZED_BY_LABEL[a.summarizedBy]}</span>
      </div>

      <h2 className="headline font-serif text-[30px] font-black leading-[1.22] tracking-[0.01em] text-white sm:text-[40px] xl:text-[46px]">
        <ExtLink href={a.url}>{a.title}</ExtLink>
      </h2>
      <p className="mt-2 text-[12px] leading-snug text-dim">
        元記事：{a.source}「{a.originalTitle}」
      </p>

      <div className="mt-4 grid grid-cols-1 border-t border-[var(--rule)] md:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <div className="py-4 md:pr-6">
          <p className="mb-2 text-[11px] font-black tracking-[0.2em] text-rose">3行でわかる</p>
          <ol className="summary-list lead-summary space-y-2.5 font-serif text-[17px] font-bold leading-[1.75] text-paper sm:text-[18px]">
            {summaryLines(a).map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
          <ExtLink
            href={a.url}
            className="ext mt-4 inline-block border border-rose px-3 py-1 text-[13px] font-black text-rose transition-colors hover:bg-rose hover:text-white"
          >
            元記事を読む（{a.source}）
          </ExtLink>
        </div>

        <aside className="neon-box mb-1 mt-4 self-start bg-[#160a12]" aria-label="SIer営業の着眼点">
          <h3 className="angle-box-head px-4 py-1.5 text-[15px]">SIer営業の着眼点</h3>
          <p className="px-4 pt-3 text-[14.5px] font-medium leading-[1.8] text-paper">{a.salesAngle}</p>
          {a.talkLine && (
            <div className="mx-4 mb-4 mt-3 border-t border-dashed border-rose/60 pt-3">
              <p className="mb-1 text-[11px] font-black tracking-widest text-rose">商談でのひと言</p>
              <p className="talk-quote text-[16px] leading-[1.7] text-white">{a.talkLine}</p>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
