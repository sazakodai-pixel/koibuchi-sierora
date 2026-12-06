import { CATEGORY_BY_SLUG, type Article, type CategorySlug } from "@/lib/news-types";
import { shortTime } from "@/lib/news";

export function CatTag({ slug }: { slug: CategorySlug }) {
  return (
    <span className="cat-tag" data-cat={slug}>
      {CATEGORY_BY_SLUG[slug].short}
    </span>
  );
}

export function Meter({ value }: { value: number }) {
  return (
    <span className="meter" role="img" aria-label={`重要度 ${value}/5`} title={`重要度 ${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= value ? "on" : undefined} />
      ))}
    </span>
  );
}

export function Meta({ a, meter = true, className = "" }: { a: Article; meter?: boolean; className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-none ${className}`}>
      <CatTag slug={a.category} />
      <time dateTime={a.publishedAt} className="font-bold tabular-nums text-rose">
        {shortTime(a.publishedAt)}
      </time>
      <span className="font-bold text-dim">{a.source}</span>
      {meter && <Meter value={a.importance} />}
    </p>
  );
}

export function ExtLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
