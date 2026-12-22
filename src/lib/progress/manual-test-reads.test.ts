import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";
import { loadManualProgress } from "./load-manual-progress";
import { loadSupervisorProgress } from "./load-supervisor-progress";

const program = {id: "manual", content_key: "bhw-reference-manual", title_en: "Manual", title_fil: "Manwal"};
const bhw = {id:"learner", username:"test", full_name:"Test", org_unit_name:null};

it.each(["learner", "supervisor"])("keeps Chapter 3 in %s progress but out of mixed assessment reads", async (role) => {
  const chapters = [1, 2, 3].map(n => ({
    id: "ch" + n, program_id: program.id, chapter_key: "chapter-" + n,
    course_id: "c" + n, availability: "available", position: n - 1,
  }));
  const rows: Record<string, unknown[]> = {
    training_programs: [program],
    training_program_chapters: chapters,
    courses: chapters.map(ch => ({id:ch.course_id})),
    course_modules: [{id:"m",course_id:"c3",type:"text",position:0}],
    course_lessons: [{id:"l",module_id:"m",required:true,position:0}],
  };
  const reads = new Map<string, string | null>();
  const db = createClient("http://127.0.0.1:54321", "test-key", {
    auth: {persistSession:false, autoRefreshToken:false},
    global: {fetch: async (input, init) => {
      const url = new URL(String(input));
      const table = url.pathname.split("/").at(-1)!;
      reads.set(table, init?.body ? JSON.parse(String(init.body)).p_course_ids.join(",") : url.searchParams.get("course_id"));
      return new Response(JSON.stringify(rows[table] ?? []), {headers: {"Content-Type":"application/json"}});
    }},
  });
  const progress = role === "learner"
    ? (await loadManualProgress(db, bhw.id))[0]
    : (await loadSupervisorProgress(db, program, [bhw]))[0].progress;
  expect(progress.chapters[2].counts.total).toBe(1);
  expect(reads.get("course_test_attempts")).toBe("in.(c1,c2)");
  expect(reads.get("certificates")).toBe("in.(c1,c2,c3)");
  if (role === "learner") expect(reads.get("rpc_course_test_bank_available")).toBe("c1,c2");
  else expect(reads.get("course_test_questions_current")).toBe("in.(c1,c2)");
});
