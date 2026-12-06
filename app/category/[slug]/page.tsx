import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Frame } from "@/components/Frame";
import { LeadArticle } from "@/components/LeadArticle";
import { NavTabs } from "@/components/NavTabs";
import { NewsGrid, SectionHead } from "@/components/NewsGrid";
import { articlesIn, CATEGORIES } from "@/lib/news";
import { CATEGORY_BY_SLUG, isCategorySlug, type CategorySlug } from "@/lib/news-types";

const DESC: Record<CategorySlug, string> = {
  infra: "クラウド、データセンター、サーバー・ネットワーク、仮想化。顧客の更改と移行の時期をつかむ面。",
  app: "基幹・業務システム、SaaS、ローコード、開発言語。システム刷新と内製化の話題を拾う面。",
  ai: "生成AI、AIエージェント、データ基盤。PoCの次の一手を探る顧客との会話に使う面。",
  security: "脆弱性、情報漏えい、規制とガバナンス。顧客の対策を点検するきっかけを探す面。",
  industry: "SIer各社、官公庁・自治体、IT投資と人材。競合と市場の動きを追う面。",
};

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategorySlug(slug)) return {};
  const c = CATEGORY_BY_SLUG[slug];
  return { title: c.label, description: DESC[slug] };
}

// URL（params）を読むのはタブと本文だけ。題字・速報・サイドバーは全カテゴリで共通の枠として先に出す
export default function CategoryPage({ params }: { params: Params }) {
  return (
    <Frame
      nav={
        <Suspense fallback={<NavTabs />}>
          <CategoryNav params={params} />
        </Suspense>
      }
    >
      <Suspense fallback={<CategorySkeleton />}>
        <CategoryBody params={params} />
      </Suspense>
    </Frame>
  );
}

async function CategoryNav({ params }: { params: Params }) {
  const { slug } = await params;
  return <NavTabs active={isCategorySlug(slug) ? slug : undefined} />;
}

async function CategoryBody({ params }: { params: Params }) {
  const { slug } = await params;
  if (!isCategorySlug(slug)) notFound();
  const c = CATEGORY_BY_SLUG[slug];
  const [lead, ...rest] = articlesIn(slug);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-1 border-b-[3px] border-double border-rose pb-2">
        <h2 className="font-serif text-[28px] font-black leading-none text-white sm:text-[34px]">
          {c.label}
          <span className="neon-pink">面</span>
        </h2>
        <p className="text-[12.5px] leading-snug text-dim">{DESC[slug]}</p>
        <p className="ml-auto text-[12px] font-black text-rose">本日 {rest.length + (lead ? 1 : 0)} 本</p>
      </div>
      {lead ? (
        <LeadArticle a={lead} kicker={`${c.short}面トップ`} />
      ) : (
        <p className="py-8 text-[14px] text-dim">この分野の本日の掲載記事はありません。</p>
      )}
      {rest.length > 0 && (
        <>
          <SectionHead title={`${c.label}のニュース`} note={`重要度順・${rest.length}本`} />
          <NewsGrid items={rest} />
        </>
      )}
    </>
  );
}

/** 本文が届くまでの仮の紙面（面見出しとトップ記事の枠だけ） */
function CategorySkeleton() {
  return (
    <div aria-hidden className="min-h-[70vh]">
      <div className="mt-4 border-b-[3px] border-double border-rose pb-2">
        <div className="h-[34px] w-64 bg-ink-3" />
      </div>
      <div className="mt-6 h-5 w-48 bg-ink-3" />
      <div className="mt-4 h-[46px] w-4/5 bg-ink-3" />
      <div className="mt-6 grid grid-cols-1 border-t border-[var(--rule)] pt-4 md:grid-cols-[minmax(0,1fr)_360px] md:gap-6">
        <div className="space-y-3">
          <div className="h-5 bg-ink-3" />
          <div className="h-5 bg-ink-3" />
          <div className="h-5 w-3/4 bg-ink-3" />
        </div>
        <div className="neon-box mt-4 h-48 md:mt-0" />
      </div>
    </div>
  );
}
