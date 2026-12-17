"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/lib/nav/nav-items";

type Props = {
  item: NavItem;
  label: string;
};

// "prefix" items (e.g. Knowledge Base) also activate for their sub-routes
// (/kb/some-article), matching item.match from getNavItems.
export function isNavItemActive(pathname: string, item: Pick<NavItem, "href" | "match">): boolean {
  if (item.match === "prefix") {
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }
  return pathname === item.href;
}

export function NavLink({ item, label }: Props) {
  const pathname = usePathname();
  const active = isNavItemActive(pathname, item);

  return (
    <Link prefetch={false}
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-full px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        active ? "bg-primary/10 font-semibold text-ink" : "font-medium text-ink/75 hover:bg-ink/5 hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );
}
