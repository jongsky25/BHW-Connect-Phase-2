// Loaded by the disposable Playwright web server only. Exercise the real
// adapter, request schema, usage accounting, response parser and admin flow.
// Keep the synthetic response out of the application and its production build.
import assert from "node:assert/strict";

const database = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
assert(["127.0.0.1", "localhost", "[::1]"].includes(database.hostname));
assert.equal(process.env.GEMINI_API_KEY, "playwright-only");
assert(!process.env.VERCEL);

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== "generativelanguage.googleapis.com") return originalFetch(input, init);
  const request = new Request(input, init);
  assert.equal(url.pathname, "/v1beta/models/playwright-draft:generateContent");
  assert.equal(url.searchParams.get("key"), "playwright-only");
  assert.equal(request.method, "POST");
  const { contents, generationConfig } = await request.json();
  assert.equal(generationConfig.responseMimeType, "application/json");
  assert.deepEqual(generationConfig.responseSchema.required,
    ["question_fil", "question_en", "answer_fil", "answer_en", "keywords"]);
  const prompt = contents[0].parts[0].text;
  assert.match(prompt, /mataas ang presyon ng dugo/i);
  assert.doesNotMatch(prompt, /blorvik zantequ primsol/i);
  const draft = {
    question_fil: "Paano iuulat sa health center ang mataas na presyon?",
    question_en: "How can I report high blood pressure to the health center?",
    answer_fil: "Iulat ang sukat sa health center at sundin ang payo ng propesyonal sa kalusugan.",
    answer_en: "Report the reading to the health center and follow the health professional’s guidance.",
    keywords: ["presyon", "blood pressure", "health center", "pag-uulat"],
  };
  return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(draft) }] } }] });
};
