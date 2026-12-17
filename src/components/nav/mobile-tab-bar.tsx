"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/nav/nav-items";
import { OPEN_MENU_EVENT } from "./mobile-drawer";
import { NavIcon } from "./nav-icon";
import { isNavItemActive } from "./nav-link";

type Tab = { id: string; href: string; labelKey: string; match?: NavItem["match"] };

const TAB_CLASS =
  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

// Phone-only (below `md`) bottom navigation for signed-in users: Home and
// the primary destinations a BHW uses most, plus More, which opens the same
// drawer as the header's menu button. Built from the nav items the header
// already has, so no extra request.
export function MobileTabBar({ items }: { items: NavItem[] }) {
  const t = useTranslations("common");
  const pathname = usePathname();
  const byId = new Map(items.map((item) => [item.id, item]));
  const tabs: Tab[] = [
    { id: "home", href: "/home", labelKey: "tabHome" },
    ...(["courses", "chat", "kb"] as const)
      .map((id) => byId.get(id))
      .filter((item): item is NavItem => Boolean(item))
      .map((item) => ({
        id: item.id,
        href: item.href,
        match: item.match,
        labelKey: item.id === "courses" ? "tabCourses" : item.id === "chat" ? "tabChat" : "tabLibrary",
      })),
  ];

  return (
    <nav
      aria-label={t("tabBarLabel")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-surface pb-[env(safe-area-inset-bottom)] print:hidden md:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => {
          const active = isNavItemActive(pathname, { href: tab.href, match: tab.match });
          return (
            <li key={tab.id}>
              <Link
                prefetch={false}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`${TAB_CLASS} ${active ? "font-semibold text-ink" : "font-medium text-ink/75"}`}
              >
                <span className={`flex h-7 w-14 items-center justify-center rounded-full ${active ? "bg-primary/10 text-primary-text" : ""}`}>
                  <NavIcon id={tab.id} className="h-[1.35rem] w-[1.35rem]" />
                </span>
                {t(tab.labelKey)}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))}
            className={`${TAB_CLASS} w-full font-medium text-ink/75`}
          >
            <span className="flex h-7 w-14 items-center justify-center">
              <NavIcon id="more" className="h-[1.35rem] w-[1.35rem]" />
            </span>
            {t("moreLabel")}
          </button>
        </li>
      </ul>
    </nav>
  );
}
