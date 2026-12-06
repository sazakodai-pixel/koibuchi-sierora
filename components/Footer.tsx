import Link from "next/link";
import { CATEGORIES, edition, longTime, news, SUMMARIZED_BY_LABEL } from "@/lib/news";

export function Footer() {
  const e = edition();
  const methods = [...new Set(news.articles.map((a) => a.summarizedBy))].map((m) => SUMMARIZED_BY_LABEL[m]);

  return (
    <footer className="mt-10 rule-heavy bg-ink-2">
      <div className="mx-auto grid max-w-[1400px] gap-6 px-3 py-6 sm:px-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="font-serif text-[30px] font-black leading-none neon-text">
            恋渕<span className="font-sans italic">SIer</span>オラ
          </p>
          <p className="mt-2 text-[13px] font-black tracking-[0.14em] text-white">恋渕シャオラによるニュースサイト</p>
          <p className="mt-1 font-serif text-[15px] font-bold text-rose">東京に帰りたい。</p>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] font-bold">
            <li>
              <Link href="/" className="text-paper hover:text-rose">
                総合
              </Link>
            </li>
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="text-paper hover:text-rose">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="text-[12px] leading-relaxed text-dim">
          <h2 className="mb-1.5 border-b border-[var(--rule-soft)] pb-1 text-[13px] font-black text-white">この号について</h2>
          <p>
            {e.label}（第{e.issue}号）／最終更新 {longTime(news.generatedAt)}（日本時間）
          </p>
          <p>掲載 {news.articles.length} 本／要約の作り方：{methods.join("・")}</p>
          <p className="mt-2">
            各媒体のRSSから記事を集め、毎朝7時に自動で更新しています。見出し・要約・着眼点は元記事の概要をもとに作成したもので、AIによる自動生成を含みます。正確な内容は必ず元記事でご確認ください。記事の著作権は各媒体に帰属します。
          </p>
        </div>

        <div className="text-[12px] text-dim">
          <h2 className="mb-1.5 border-b border-[var(--rule-soft)] pb-1 text-[13px] font-black text-white">情報源</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            {news.sources.map((s) => (
              <li key={s.name} className="flex items-center gap-1.5">
                <span className={`inline-block h-1.5 w-1.5 ${s.ok ? "bg-rose shadow-[0_0_4px_#ff007f]" : "border border-dim"}`} aria-hidden />
                <span className={s.ok ? "text-paper/90" : "line-through"}>{s.name}</span>
                {!s.ok && <span className="text-[10px]">（取得失敗）</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mag py-1 text-center text-[11px] font-black tracking-[0.3em] text-white">SIer営業のための朝刊</p>
    </footer>
  );
}
