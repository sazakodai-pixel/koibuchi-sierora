import Link from "next/link";
import { articlesIn, CATEGORIES, shortTime } from "@/lib/news";

/** 分野別の見出し索引（見出しだけを5段で一覧） */
export function HeadlineIndex() {
  return (
    <div className="grid-ruled grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5">
      {CATEGORIES.map((c) => (
        <section key={c.slug} className="px-3 py-3">
          <h3 className="mb-2 flex items-baseline justify-between border-b border-rose pb-1">
            <Link href={`/category/${c.slug}`} className="font-serif text-[15px] font-black text-white hover:text-rose">
              {c.label}
            </Link>
          </h3>
          <ul className="space-y-1.5">
            {articlesIn(c.slug).map((a) => (
              <li key={a.id} className="text-[12.5px] leading-snug">
                <a href={`#${a.id}`} className="headline text-paper/95">
                  {a.title}
                </a>
                <span className="ml-1.5 text-[10.5px] tabular-nums text-dim">{shortTime(a.publishedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
