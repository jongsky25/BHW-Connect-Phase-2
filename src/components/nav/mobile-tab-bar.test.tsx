import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import fil from "../../../messages/fil.json";
import { FLAG_ROLE_SCOPE, type FeatureFlags } from "@/lib/flags/types";
import { getNavItems } from "@/lib/nav/nav-items";
import { OPEN_MENU_EVENT } from "./mobile-drawer";
import { MobileTabBar } from "./mobile-tab-bar";

const nav = vi.hoisted(() => ({ pathname: "/courses/abc" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

const ALL_ON = Object.fromEntries(Object.keys(FLAG_ROLE_SCOPE).map((key) => [key, true])) as FeatureFlags;

function show(locale: "en" | "fil", flags: FeatureFlags = ALL_ON) {
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : fil}>
      <MobileTabBar items={getNavItems({ role: "bhw", flags })} />
    </NextIntlClientProvider>,
  );
  return screen.getByRole("navigation", { name: (locale === "en" ? en : fil).common.tabBarLabel });
}

afterEach(cleanup);

describe("MobileTabBar", () => {
  it("links Home and the primary destinations, marking the current one", () => {
    const bar = show("en");
    const links = within(bar).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/home", "/courses", "/chat", "/kb"]);
    expect(within(bar).getByRole("link", { name: "Courses" })).toHaveAttribute("aria-current", "page");
    expect(within(bar).getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("leaves out a destination whose feature is off", () => {
    const bar = show("fil", { ...ALL_ON, elearning: false });
    expect(within(bar).queryByRole("link", { name: fil.common.tabCourses })).not.toBeInTheDocument();
    expect(within(bar).getAllByRole("link")).toHaveLength(3);
  });

  it("opens the main menu drawer from More", () => {
    const listener = vi.fn();
    window.addEventListener(OPEN_MENU_EVENT, listener);
    const bar = show("en");
    fireEvent.click(within(bar).getByRole("button", { name: en.common.moreLabel }));
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_MENU_EVENT, listener);
  });
});
