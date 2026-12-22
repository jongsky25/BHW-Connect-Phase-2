import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotesMarkdown } from "./notes-markdown";
import { FacilitatorRoster } from "./facilitator-roster";
import { LessonFacilitatorGuide, SubchapterFacilitatorGuide } from "./facilitator-guide";
import activityCards from "../../../content/training/day1-basic-competencies/modules/01-tungkulin-ng-bhw/activities.json";
import competency from "../../../content/training/day1-basic-competencies/modules/01-tungkulin-ng-bhw/competency.json";
import moduleContent from "../../../content/training/day1-basic-competencies/modules/01-tungkulin-ng-bhw/module.json";
import visualContent from "../../../content/training/day1-basic-competencies/modules/01-tungkulin-ng-bhw/visuals/visuals.json";
import { readFileSync } from "node:fs";
import type { FacilitatorActivity } from "@/lib/elearning/activities";
import type { CourseModuleFacilitatorNotes, CourseModuleVisual } from "@/lib/elearning/types";

const state = vi.hoisted(() => ({ rpc: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: state.refresh }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc: state.rpc }) }));

beforeEach(() => {
  state.rpc.mockReset();
  state.refresh.mockReset();
});
afterEach(cleanup);

describe("SubchapterFacilitatorGuide", () => {
  const sourceVisuals: CourseModuleVisual[] = visualContent.visuals.map((visual, index) => ({
    ...visual,
    id: `visual-${index}`,
    module_id: "module-1",
    primitive: visual.primitive as CourseModuleVisual["primitive"],
    tier: visual.tier as CourseModuleVisual["tier"],
    svg_markup: readFileSync(`content/training/day1-basic-competencies/modules/01-tungkulin-ng-bhw/visuals/${visual.file}`, "utf8"),
    image_url: null,
  }));
  const shared = {
    lang: "fil" as const,
    lessons: [],
    objectives: [],
    notes: null,
    roster: [],
    observations: [],
    moduleId: "module-1",
    rosterTruncated: false,
    href: "/training/program/chapter/module-1",
    slidesContent: <p>Mga slide ng aralin</p>,
  };

  it.each(['en','fil'] as const)('keeps every authored criterion and level while making rubric comparisons optional (%s)',lang=>{
    const notes={...competency,id:'n',module_id:'module-1',notes_en:'',notes_fil:''};
    const objectives=lang==='en'?moduleContent.objectives_en:moduleContent.objectives_fil;
    const {container}=render(<SubchapterFacilitatorGuide {...shared} lang={lang} objectives={objectives} notes={notes} view="competency"/>);
    expect(screen.getByText(competency[`competency_statement_${lang}`])).toBeVisible();
    const nav=screen.getByRole('navigation',{name:lang==='en'?'Jump to an indicator':'Pumunta sa indicator'});
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
    for(const [i,indicator] of competency.observation_indicators.entries()){
      const card=container.querySelector(`#competency-indicator-${i+1}`)! as HTMLElement;
      expect(within(nav).getByRole('link',{name:`Indicator ${i+1}`})).toHaveAttribute('href',`#competency-indicator-${i+1}`);
      expect(card).toHaveAttribute('tabindex','-1');
      expect(within(card).getByRole('heading',{name:`Indicator ${i+1}`})).toBeVisible();
      expect(within(card).getByText(objectives[indicator.objective_index])).toBeVisible();
      expect(within(card).getByText(indicator[`observable_${lang}`])).toBeVisible();
      expect(within(card).getByText(indicator[`not_yet_${lang}`])).toBeVisible();
      const summary=within(card).getByText(lang==='en'?'Compare the three levels':'Ihambing ang tatlong antas');
      expect(summary.closest('details')).not.toHaveAttribute('open');
      fireEvent.click(summary);
      for(const key of ['kaya_na','kailangan_practice','hindi_pa'] as const){
        expect(within(card).getByText(indicator.levels[`${key}_${lang}`])).toBeVisible();
      }
    }
    expect(state.rpc).not.toHaveBeenCalled();expect(state.refresh).not.toHaveBeenCalled();
    expect(new Set([...container.querySelectorAll('[id]')].map(n=>n.id)).size).toBe(container.querySelectorAll('[id]').length);
  });
  it.each(['en','fil'] as const)('shows the three approved HEPO diagrams as references without changing the rubric (%s)',lang=>{
    const notes={...competency,id:'n',module_id:'module-1',notes_en:'',notes_fil:''};
    render(<SubchapterFacilitatorGuide {...shared} lang={lang} notes={notes} view="competency" visuals={sourceVisuals}/>);
    const references=screen.getByRole('region',{name:lang==='en'?'Reference diagrams':'Mga dayagram bilang sanggunian'});
    expect(within(references).getAllByRole('img')).toHaveLength(3);
    for(const visual of visualContent.visuals){
      expect(within(references).getByRole('img',{name:visual[`alt_text_${lang}`]})).toBeVisible();
      expect(within(references).getByText(visual[`caption_${lang}`])).toBeVisible();
    }
    expect(screen.getAllByText(lang==='en'?'Compare the three levels':'Ihambing ang tatlong antas')).toHaveLength(4);
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it('handles missing notes and objectives without fabricated criteria or shortcuts',()=>{
    const {rerender}=render(<SubchapterFacilitatorGuide {...shared} lang="en" view="competency"/>);
    expect(screen.getByText('No indicators authored for this subchapter yet.')).toBeVisible();
    expect(screen.queryByRole('navigation',{name:'Jump to an indicator'})).toBeNull();
    const notes={...competency,observation_indicators:[competency.observation_indicators[0]],id:'n',module_id:'module-1',notes_en:'',notes_fil:''};
    rerender(<SubchapterFacilitatorGuide {...shared} lang="en" notes={notes} view="competency"/>);
    expect(screen.queryByRole('navigation',{name:'Jump to an indicator'})).toBeNull();
    expect(screen.queryByText('Objective')).toBeNull();
    expect(screen.getByText(competency.observation_indicators[0].observable_en)).toBeVisible();
  });

  it("shows one selected subpage and keeps BHW Slides inside the guide card", () => {
    render(<SubchapterFacilitatorGuide {...shared} view="slides" />);
    const slidesLink = screen.getByRole("link", { name: /BHW Slides/ });
    expect(slidesLink).toHaveAttribute("aria-current", "page");
    expect(slidesLink).toHaveAttribute("href", "/training/program/chapter/module-1?view=slides");
    expect(screen.getByText("Mga slide ng aralin")).toBeInTheDocument();
    expect(screen.queryByText("1. Ano ang natututuhan ng BHW dito")).not.toBeInTheDocument();
  });

  it("keeps authored activities available as their own guide view", () => {
    const notes = { activities: [activityCards[0]] } as unknown as CourseModuleFacilitatorNotes;
    render(<SubchapterFacilitatorGuide {...shared} notes={notes} view="activities" />);
    expect(screen.getByRole("link", { name: /Mga gawain/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { name: "Mga gawaing maaari mong gawin" })).toBeInTheDocument();
  });
  it.each(['en','fil'] as const)('provides the lesson links promised by the run view (%s)',lang=>{
    render(<SubchapterFacilitatorGuide {...shared} lang={lang} view="run" lessons={[{id:'records',href:'/training/program/chapter/module-1/records',title:'Records',objectives:[],takeaways:[]}]}/>);
    const nav=screen.getByRole('navigation',{name:lang==='en'?'Lesson facilitation guides':'Mga gabay ng facilitator sa bawat aralin'});
    expect(within(nav).getByRole('link',{name:'Records'})).toHaveAttribute('href','/training/program/chapter/module-1/records');
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it('does not invent lesson guide links when no published lessons are available',()=>{
    render(<SubchapterFacilitatorGuide {...shared} view="run"/>);
    expect(screen.queryByRole('navigation',{name:'Mga gabay ng facilitator sa bawat aralin'})).not.toBeInTheDocument();
  });
});

describe('lesson group-learning navigation',()=>{
  it.each(['en','fil'] as const)('links only available authored group sections to their real focusable bodies (%s)',lang=>{
    const notes='## [opening] Opening prompt\n\nAsk what is known.\n\n## [practice] Group practice\n\nTry the fictional example.\n\n## [support] Follow up\n\nRepeat with support.\n\n## [sources-review] Source\n\nKeep this source.';
    const {container}=render(<LessonFacilitatorGuide lang={lang} notesMarkdown={notes} indicators={[]} objectives={[]}/>);
    const nav=screen.getByRole('navigation',{name:lang==='en'?'Discussion, practice and follow-up':'Talakayan, pagsasanay at follow-up'});
    expect(within(nav).getAllByRole('link').map(n=>n.getAttribute('href'))).toEqual(['#lesson-guide-opening-content','#lesson-guide-practice-content','#lesson-guide-support-content']);
    for(const link of within(nav).getAllByRole('link'))expect(container.querySelector(link.getAttribute('href')!)).toHaveAttribute('tabindex','-1');
    expect(container.textContent).toContain('Keep this source.');
    expect(within(nav).queryByRole('link',{name:'Source'})).toBeNull();
    expect(state.rpc).not.toHaveBeenCalled();
  });
  it.each([null,'Legacy notes without structured headings'])('retains missing/legacy notes without invented workflow links: %s',notes=>{
    render(<LessonFacilitatorGuide lang="en" notesMarkdown={notes} indicators={[]} objectives={[]}/>);
    expect(screen.queryByRole('navigation',{name:'Discussion, practice and follow-up'})).toBeNull();
    expect(screen.getByText(notes??'No guide authored for this lesson yet.')).toBeInTheDocument();
  });
});

describe("NotesMarkdown", () => {
  it("renders lists, tables and emphasis", () => {
    render(<NotesMarkdown markdown={"Say *this*.\n\n1. **First** step\n   continues here\n2. Second\n\n| Part | Time |\n|---|---|\n| Opening | 30 min |"} />);
    expect(screen.getByText("this", { selector: "em" })).toBeInTheDocument();
    expect(screen.getByText("First", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText(/continues here/)).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "30 min" })).toBeInTheDocument();
  });

  it("shows authored HTML as text, never markup", () => {
    const { container } = render(<NotesMarkdown markdown={'<img src=x onerror="alert(1)"> <script>alert(1)</script>'} />);
    expect(container.querySelector("img,script")).toBeNull();
    expect(container.textContent).toContain("<script>");
  });
});

describe("FacilitatorRoster", () => {
  const indicators = [{ objective_index: 0, observable: "Names the three roles", levels: { kaya_na: "Unprompted", kailangan_practice: "With prompts", hindi_pa: "Needs a demo" } }];
  const rows = [{ id: "b1", name: "Rosa Cruz", unit: "Barangay Uno", lessonsDone: 1, pretest: 60, posttest: null, certified: false }];

  it.each(["fil","en"] as const)("uses scoped lesson follow-up without inventing a Chapter 3 post-test in %s", lang => {
    const people = [{...rows[0], pretest:null}, {...rows[0], id:"b2", name:"Paz", pretest:null, lessonsDone:2}];
    render(<FacilitatorRoster monitoring="chapter-3" lang={lang} moduleId="m1" rows={people} indicators={indicators} observations={[]} lessonCount={2}/>);
    const roster=within(screen.getByRole("list",{name:/Listahan ng mga BHW|BHW roster/}));
    expect(screen.queryByText(/post-?test/i)).toBeNull();
    fireEvent.click(screen.getByRole("button",{name:/Lessons remaining|May kulang na aralin/}));
    expect(roster.getByText("Rosa Cruz")).toBeVisible();
    expect(roster.queryByText("Paz")).toBeNull();
    fireEvent.click(screen.getByRole("button",{name:/First observation due|Para sa unang obserbasyon/}));
    expect(roster.getByText("Paz")).toBeVisible();
    expect(roster.queryByText("Rosa Cruz")).toBeNull();
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("filters Chapter 2 follow-up without counting zero scores as missing", () => {
    const people = [...rows, {...rows[0], id:"b2", name:"Paz", lessonsDone:2, posttest:0}];
    render(<FacilitatorRoster monitoring="chapter-2" lang="en" moduleId="m1" rows={people} indicators={indicators} observations={[]} lessonCount={2}/>);
    fireEvent.click(screen.getByRole("button",{name:"No recorded post-test (1)"}));
    expect(screen.getByText("Rosa Cruz")).toBeVisible();
    expect(screen.queryByText("Posttest: 0%", {exact:false})).toBeNull();
    fireEvent.click(screen.getByRole("button",{name:"First observation due (1)"}));
    expect(screen.getByText("Posttest: 0%", {exact:false})).toBeVisible();
    expect(screen.queryByText("Rosa Cruz")).toBeNull();
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("links a selected eligible activity to the observation RPC", async () => {
    state.rpc.mockResolvedValue({error:null});
    const card=activityCards[0] as FacilitatorActivity;
    render(<FacilitatorRoster lang="en" moduleId="m1" rows={rows} indicators={indicators} observations={[]} lessonCount={2} activities={[card,{...card,id:'unrelated',title:{en:'Unrelated',fil:'Iba'},objective_indices:[2]}]}/>);
    fireEvent.click(screen.getByRole('button',{name:'Record observation'}));
    expect(screen.queryByRole('option',{name:'Unrelated'})).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox',{name:'Activity observed (optional)'}),{target:{value:card.id}});
    fireEvent.click(screen.getByRole('radio',{name:/Kailangan pa ng practice/}));
    fireEvent.click(screen.getByRole('button',{name:'Save'}));
    await waitFor(()=>expect(state.rpc).toHaveBeenCalledWith('rpc_competency_observation_record_activity',expect.objectContaining({p_activity_id:card.id,p_activity_version:1,p_objective_index:0})));
  });

  it("records an observation through the RPC and refreshes", async () => {
    state.rpc.mockResolvedValue({ error: null });
    render(<FacilitatorRoster lang="en" moduleId="m1" rows={rows} indicators={indicators} observations={[]} lessonCount={2} />);
    expect(screen.getByText(/Ind\. 1: not observed/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Record observation" }));
    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Kailangan pa ng practice/ }));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Needed one prompt" } });
    fireEvent.click(save);
    await waitFor(() => expect(state.refresh).toHaveBeenCalled());
    expect(state.rpc).toHaveBeenCalledWith("rpc_competency_observation_record", {
      p_bhw_user_id: "b1", p_module_id: "m1", p_objective_index: 0, p_level: "kailangan_practice", p_note: "Needed one prompt",
    });
    expect(screen.getByRole("status")).toHaveTextContent("Observation recorded for Rosa Cruz.");
  });

  it("lists follow-ups oldest first and BHWs ready to observe, and opens the right indicator", () => {
    const two = [...indicators, { objective_index: 1, observable: "Gives an example", levels: indicators[0].levels }];
    const people = [
      ...rows,
      { id: "b2", name: "Lito Reyes", unit: null, lessonsDone: 2, pretest: null, posttest: null, certified: false },
      { id: "b3", name: "Ana Santos", unit: null, lessonsDone: 2, pretest: null, posttest: null, certified: false },
    ];
    const obs = (id: string, bhw: string, index: number, level: "kaya_na" | "kailangan_practice" | "hindi_pa", at: string, note = "") =>
      ({ id, bhw_user_id: bhw, observer_user_id: "f", module_id: "m1", objective_index: index, level, note, observed_at: at });
    render(<FacilitatorRoster lang="en" moduleId="m1" rows={people} indicators={two} lessonCount={2} observations={[
      obs("o1", "b1", 0, "hindi_pa", "2026-09-10T00:00:00Z"),
      obs("o2", "b1", 0, "kaya_na", "2026-09-12T00:00:00Z"),
      obs("o3", "b1", 1, "kailangan_practice", "2026-09-11T00:00:00Z", "Needed a prompt"),
      obs("o4", "b2", 0, "hindi_pa", "2026-09-01T00:00:00Z"),
    ]} />);
    const panel = screen.getByRole("heading", { name: "Needs follow-up" }).parentElement!;
    const items = within(panel).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatch(/^Lito Reyes · Ind\. 1: Hindi pa/);
    expect(items[1]).toMatch(/^Rosa Cruz · Ind\. 2: Kailangan pa ng practice.*Needed a prompt/);
    expect(within(panel).getByText(/not yet observed/).parentElement).toHaveTextContent("Ana Santos");
    fireEvent.click(within(panel).getAllByRole("button", { name: "Re-observe" })[1]);
    expect(screen.getByRole("combobox", {name:"Indicator"})).toHaveValue("1");
  });

  it("explains a rejected recording", async () => {
    state.rpc.mockResolvedValue({ error: { message: "not authorized" } });
    render(<FacilitatorRoster lang="fil" moduleId="m1" rows={rows} indicators={indicators} observations={[]} lessonCount={2} />);
    fireEvent.click(screen.getByRole("button", { name: "Magtala ng obserbasyon" }));
    fireEvent.click(screen.getByRole("radio", { name: /Kaya na/ }));
    fireEvent.click(screen.getByRole("button", { name: "Itala" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wala kang pahintulot");
    expect(state.refresh).not.toHaveBeenCalled();
  });

  it("explains a missing Chapter 1 qualification", async () => {
    state.rpc.mockResolvedValue({ error: { message: "revised assessor authority required" } });
    render(<FacilitatorRoster lang="en" moduleId="m1" rows={rows} indicators={indicators} observations={[]} lessonCount={2} />);
    fireEvent.click(screen.getByRole("button", { name: "Record observation" }));
    fireEvent.click(screen.getByRole("radio", { name: /Kaya na/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("not yet qualified for Chapter 1");
  });
});
