import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import fil from "../../../messages/fil.json";
import { InitialAvatar, TimeAgo } from "@/components/forum/forum-meta";
import ForumPage from "./page";

const state = vi.hoisted(() => ({ locale: "fil", limits: [] as number[] }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw Error(url); } }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => state.locale,
  getTranslations: async (namespace: string) => (key: string) =>
    ((state.locale === "en" ? en : fil) as unknown as Record<string, Record<string, string>>)[namespace][key],
}));
vi.mock("@/lib/supabase/request", () => ({
  getRequestFeatureFlags: async () => ({ forum: true }),
  getRequestAuthUser: async () => ({ data: { user: { id: "auth-1" } } }),
  getRequestAppUser: async () => ({ id: "u1", role: "bhw" }),
}));

const category = { id: "c1", slug: "c", name_fil: "Nutrisyon", name_en: "Nutrition", description_fil: "", description_en: "", sort_order: 0 };
const thread = {
  id: "t1", title: "Paano mag-timbang ng sanggol?", author_full_name: "Rosa Cruz", tags: ["timbang"],
  created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), category_id: "c1",
  forum_categories: { name_fil: "Nutrisyon", name_en: "Nutrition" },
};
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => {
      const data = table === "forum_categories" ? [category] : [thread];
      const query: Record<string, unknown> = {};
      for (const method of ["select", "eq", "is", "order", "contains"]) query[method] = () => query;
      query.limit = (n: number) => { state.limits.push(n); return query; };
      query.returns = async () => ({ data });
      return query;
    },
  }),
}));

afterEach(cleanup);
beforeEach(() => Object.assign(state, { locale: "fil", limits: [] }));

it("lists a bounded set of threads with author, time and the category in the user's language", async () => {
  render(await ForumPage({ searchParams: Promise.resolve({}) }));
  expect(state.limits).toEqual([50]);
  const link = screen.getByRole("link", { name: /Paano mag-timbang ng sanggol\?/ });
  expect(link).toHaveAttribute("href", "/forum/t1");
  expect(link).toHaveTextContent("Rosa Cruz");
  expect(link).toHaveTextContent("Nutrisyon");
  expect(link).not.toHaveTextContent("Nutrition");
  expect(screen.getByRole("link", { name: "Nutrisyon" })).toHaveAttribute("href", "/forum?category=c1");
  expect(screen.getByRole("link", { name: /Bagong thread/ })).toHaveAttribute("href", "/forum/new");
});

it("marks the selected category as the current filter", async () => {
  render(await ForumPage({ searchParams: Promise.resolve({ category: "c1" }) }));
  expect(screen.getByRole("link", { name: "Nutrisyon" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: fil.forum.allCategories })).not.toHaveAttribute("aria-current");
});

it("says how long ago a post was made, in either language, keeping the exact time", () => {
  const now = Date.parse("2026-12-17T12:00:00Z");
  const { container, rerender } = render(<TimeAgo iso="2026-12-17T10:00:00Z" locale="en" now={now} />);
  expect(container.querySelector("time")).toHaveAttribute("dateTime", "2026-12-17T10:00:00Z");
  expect(container).toHaveTextContent("2 hours ago");
  rerender(<TimeAgo iso="2026-12-16T12:00:00Z" locale="en" now={now} />);
  expect(container).toHaveTextContent("yesterday");
  rerender(<TimeAgo iso="2026-12-17T11:59:40Z" locale="fil" now={now} />);
  expect(container.textContent).not.toBe("");
});

it("draws a decorative initial avatar", () => {
  const { container } = render(<InitialAvatar name="rosa" />);
  expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  expect(container).toHaveTextContent("R");
});
