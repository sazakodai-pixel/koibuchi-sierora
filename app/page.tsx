import { Frame } from "@/components/Frame";
import { HeadlineIndex } from "@/components/HeadlineIndex";
import { LeadArticle } from "@/components/LeadArticle";
import { NewsGrid, SectionHead } from "@/components/NewsGrid";
import { news } from "@/lib/news";

export default function Home() {
  const [lead, ...rest] = news.articles;
  const sub = rest.slice(0, 2);
  const others = rest.slice(2);

  return (
    <Frame active="top">
      {lead && <LeadArticle a={lead} />}
      {sub.length > 0 && (
        <>
          <SectionHead title="準トップ" note="けさ押さえておきたい2本" />
          <NewsGrid items={sub} variant="sub" />
        </>
      )}
      <SectionHead title="主要ニュース" note={`重要度順・${others.length}本`} />
      <NewsGrid items={others} />
      <SectionHead id="index" title="分野別 見出し索引" note="見出しだけで全記事を一覧" />
      <HeadlineIndex />
    </Frame>
  );
}
