import Link from "next/link";
import { CATEGORIES } from "@/lib/news";
import type { CategorySlug } from "@/lib/news-types";

export type Active = "top" | CategorySlug;

export function NavTabs({ active }: { active?: Active }) {
  const tabs = [{ href: "/", label: "総合", key: "top" as Active }].concat(
    CATEGORIES.map((c) => ({ href: `/category/${c.slug}`, label: c.label, key: c.slug as Active })),
  );
  return (
    <nav aria-label="カテゴリ" className="mag shadow-[0_0_18px_rgba(255,0,127,0.55)]">
      <ul className="flex overflow-x-auto [scrollbar-width:none]">
        {tabs.map((t) => (
          <li key={t.key} className="shrink-0">
            <Link href={t.href} className="tab" aria-current={active === t.key ? "page" : undefined}>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
