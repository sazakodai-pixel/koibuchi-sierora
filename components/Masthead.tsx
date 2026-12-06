import Link from "next/link";
import { CATEGORIES, edition, news, topOf } from "@/lib/news";

export function Masthead() {
  const e = edition();
  const lead = news.articles[0];

  return (
    <header>
      {/* 最上段の細帯 */}
      <div className="flex items-center justify-between gap-3 rule-soft-b py-1 text-[11px] font-bold tracking-wider text-dim">
        <p className="truncate">
          <span className="neon-pink">SIer営業のための朝刊</span>
          <span className="mx-2 text-pink/60">｜</span>アプリもインフラも、毎朝ひと目で
          <span className="mx-2 text-pink/60">｜</span>本日 {news.articles.length} 本掲載
        </p>
        <p className="hidden shrink-0 sm:block">
          毎朝7時更新<span className="mx-2 text-pink/60">｜</span>購読無料
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,600px)]">
        {/* 題字（右上・必須） */}
        <div className="order-first md:col-span-2 xl:order-none xl:col-span-1 xl:col-start-3 xl:row-start-1">
          <div className="sign px-7 pb-7 pt-6 sm:px-10">
            <div className="relative z-10 flex flex-col items-end text-right">
              <p className="mb-2 flex flex-wrap justify-end gap-1.5">
                <span className="sign-tag">SIer営業専門</span>
                <span className="sign-tag">毎朝7時更新</span>
                <span className="sign-tag outline">入場無料</span>
              </p>
              <h1 className="sign-title neon-text text-[44px] sm:text-[64px] xl:text-[76px]">
                <Link href="/" aria-label="恋渕SIerオラ トップへ">
                  恋渕<span className="latin">SIer</span>オラ
                </Link>
              </h1>
              <p className="mt-3 border-t border-rose/70 pt-2 text-[15px] font-black tracking-[0.18em] text-white sm:text-[18px]">
                恋渕シャオラによるニュースサイト
              </p>
            </div>
          </div>
        </div>

        {/* 題字横の欄：日付・号数・タグライン */}
        <div className="flex rule-soft-b xl:col-start-1 xl:row-start-1 xl:border-b-0 xl:border-r xl:border-r-[var(--rule-soft)]">
          <div className="flex flex-col justify-center px-4 py-3 sm:px-5">
            <p className="text-[11px] font-bold tracking-wider text-dim">
              {e.year}年（令和{e.reiwa}年）
            </p>
            <p className="font-serif text-[30px] font-black leading-tight text-white sm:text-[34px]">
              {e.month}月{e.day}日
              <span className="text-[18px] sm:text-[20px]">（{e.weekdayShort}）</span>
            </p>
            <p className="mt-1 flex items-center gap-2 text-[13px] font-bold">
              <span className="chokan text-[17px]">朝刊</span>
              <span className="text-dim">第{e.issue}号</span>
            </p>
            <p className="mt-2 text-[10px] leading-snug text-dim">
              全{CATEGORIES.length}分野・{news.sources.filter((s) => s.ok).length}媒体から編集
            </p>
            <p className="sr-only">{e.label}</p>
          </div>
          <div className="flex items-center border-l border-[var(--rule-soft)] px-3 py-3">
            <p className="tagline-v neon-pink text-[19px] leading-none sm:text-[24px]">東京に帰りたい。</p>
          </div>
        </div>

        {/* けさの紙面（目次） */}
        <nav
          aria-label="けさの紙面"
          className="hidden rule-soft-b px-5 py-3 md:block xl:col-start-2 xl:row-start-1 xl:border-b-0 xl:border-r xl:border-r-[var(--rule-soft)]"
        >
          <p className="mb-1.5 flex items-baseline justify-between rule-faint-b pb-1">
            <span className="font-serif text-[15px] font-black tracking-widest text-white">けさの紙面</span>
            <span className="text-[10px] font-bold text-dim">各面のトップ記事</span>
          </p>
          <ol className="space-y-[3px] text-[13px] leading-snug">
            {lead && (
              <li className="flex gap-2">
                <span className="w-[5.6em] shrink-0 whitespace-nowrap font-black text-rose">一面</span>
                <a href={`/#${lead.id}`} className="headline truncate font-bold text-white">
                  {lead.title}
                </a>
              </li>
            )}
            {CATEGORIES.map((c) => {
              const a = topOf(c.slug);
              return (
                <li key={c.slug} className="flex gap-2">
                  <span className="w-[5.6em] shrink-0 whitespace-nowrap font-black text-rose">{c.short}</span>
                  {a ? (
                    <Link href={`/category/${c.slug}`} className="headline truncate text-paper/90">
                      {a.title}
                    </Link>
                  ) : (
                    <span className="text-dim">本日の掲載なし</span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
