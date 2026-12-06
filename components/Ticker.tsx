import { byRecency, news, shortTime } from "@/lib/news";
import { CATEGORY_BY_SLUG } from "@/lib/news-types";

/** 速報ティッカー：新しい順に10本を横に流す（動きを減らす設定では横スクロール） */
export function Ticker() {
  const items = byRecency(news.articles).slice(0, 10);
  return (
    <div className="flex items-stretch rule-b bg-ink-2 text-[13px]">
      <p className="ticker-label flex shrink-0 items-center px-3 text-[13px]">速報</p>
      <div className="ticker-viewport min-w-0 flex-1 py-1.5">
        <div className="ticker-track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0">
              {items.map((a) => (
                <li key={a.id} className="flex shrink-0 items-center gap-2 whitespace-nowrap pl-6">
                  <span className="font-bold tabular-nums text-rose">{shortTime(a.publishedAt)}</span>
                  <span className="text-[11px] font-black text-dim">[{CATEGORY_BY_SLUG[a.category].short}]</span>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={copy === 1 ? -1 : undefined}
                    className="headline font-bold text-white"
                  >
                    {a.title}
                  </a>
                  <span className="pl-4 text-pink/60" aria-hidden>
                    ／
                  </span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}
