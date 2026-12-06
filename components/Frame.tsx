import { Footer } from "./Footer";
import { Masthead } from "./Masthead";
import { NavTabs, type Active } from "./NavTabs";
import { Sidebar } from "./Sidebar";
import { Ticker } from "./Ticker";

/**
 * 紙面の枠：題字・タブ・速報・本文＋サイドバー・フッター
 * active でタブを決めるか、URL から決めるタブ（Suspense で包んだもの）を nav で渡す。
 */
export function Frame({ active, nav, children }: { active?: Active; nav?: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <div className="mx-auto max-w-[1400px] px-3 sm:px-5">
        <Masthead />
      </div>
      <div className="sticky top-0 z-30 mx-auto max-w-[1400px] sm:px-5">{nav ?? <NavTabs active={active} />}</div>
      <div className="mx-auto max-w-[1400px] px-3 sm:px-5">
        <Ticker />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]">
          <main className="min-w-0 lg:border-r lg:border-[var(--rule-soft)] lg:pr-6">{children}</main>
          <div className="lg:pl-6">
            <Sidebar />
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
