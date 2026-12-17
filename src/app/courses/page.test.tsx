import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../../messages/en.json";
import { summariseManualProgress } from "@/lib/progress/manual-progress";
import CoursesPage from "./page";

const state = vi.hoisted(() => ({ role: "bhw", progressFails: false }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw Error(url); } }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "en",
  getTranslations: async (namespace: string) => (key: string) =>
    (en as unknown as Record<string, Record<string, string>>)[namespace][key],
}));
vi.mock("@/lib/supabase/request", () => ({
  getRequestFeatureFlags: async () => ({ elearning: true }),
  getRequestAuthUser: async () => ({ data: { user: { id: "auth-1" } } }),
  getRequestAppUser: async () => ({ id: "u1", role: state.role }),
}));
vi.mock("@/lib/content/visibility", () => ({ withVisible: (query: unknown) => query }));

// One published manual, mapped to course c1, plus one standalone course c2.
const rows: Record<string, unknown[]> = {
  courses: [
    { id: "c1", title_fil: "Kabanata", title_en: "Chapter", description_fil: "", description_en: "" },
    { id: "c2", title_fil: "Ibang kurso", title_en: "Standalone course", description_fil: "", description_en: "A short course." },
  ],
  training_programs: [{ id: "p1", content_key: "bhw-reference-manual", title_fil: "Manwal", title_en: "Manual" }],
  training_program_chapters: [{ course_id: "c1" }],
};
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => {
      const result = { data: rows[table], error: null };
      const query: Record<string, unknown> = {};
      for (const method of ["select", "eq", "in", "order", "returns"]) query[method] = () => query;
      query.then = (resolve: (value: typeof result) => unknown) => resolve(result);
      return query;
    },
  }),
}));

const t = (s: string) => ({ title_fil: s, title_en: s });
const progress = summariseManualProgress({
  program: { id: "p1", content_key: "bhw-reference-manual", ...t("Manual") },
  chapters: [{ id: "ch1", chapter_key: "chapter-1", position: 0, course_id: "c1", availability: "available", ...t("One") }],
  publishedCourseIds: ["c1"],
  modules: [{ id: "m1", course_id: "c1", position: 0, type: "lesson", ...t("Sub") }],
  lessons: [{ id: "l1", module_id: "m1", position: 0, required: true, ...t("L1") }],
  courseProgress: [], completedLessonIds: [], resumes: [], attempts: [], certificates: [], questionBankCourseIds: ["c1"],
});
vi.mock("@/lib/progress/load-manual-progress", () => ({
  loadManualProgress: async () => {
    if (state.progressFails) throw new Error("boom");
    return [progress];
  },
}));

afterEach(cleanup);
beforeEach(() => Object.assign(state, { role: "bhw", progressFails: false }));

it("shows a BHW their manual progress, other courses, and practice tools", async () => {
  render(await CoursesPage());
  expect(screen.getByRole("region", { name: "My training" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Other courses" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Standalone course/ })).toHaveAttribute("href", "/courses/c2");
  // The manual appears once, as the progress card, not again as a plain card.
  expect(screen.queryByRole("link", { name: /^BHW Reference Manual/ })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /My test results/ })).toHaveAttribute("href", "/my-results");
  // e2e/plant-aids and e2e/content-clarifications find these by "… pilot".
  expect(screen.getByRole("link", { name: /reference aid.*pilot/i })).toHaveAttribute("href", "/plant-aids");
  expect(screen.getByRole("link", { name: /Content clarifications.*pilot/ })).toHaveAttribute("href", "/content-clarifications");
});

it("lists the manual as a plain card for roles without learner progress", async () => {
  state.role = "admin";
  render(await CoursesPage());
  expect(screen.queryByRole("region", { name: "My training" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /^BHW Reference Manual/ })).toHaveAttribute("href", "/training/p1");
  expect(screen.queryByRole("link", { name: /My test results/ })).not.toBeInTheDocument();
});

it("still lists the manual when progress cannot load", async () => {
  state.progressFails = true;
  render(await CoursesPage());
  expect(screen.getByRole("link", { name: /^BHW Reference Manual/ })).toHaveAttribute("href", "/training/p1");
});
