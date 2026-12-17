import { kbCollection, kbTopicIdentity, kbTopicTitle } from "@/lib/kb/collections";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { ArticleViewer } from "@/components/kb/article-viewer";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { COLLECTION_STYLE } from "@/components/kb/collection-style";
import { NavIcon } from "@/components/nav/nav-icon";
import { withVisible } from "@/lib/content/visibility";
import { createClient } from "@/lib/supabase/server";
import { getRequestAppUser, getRequestAuthUser, getRequestFeatureFlags } from "@/lib/supabase/request";
import { parseOnboardingProgress } from "@/lib/settings/types";
import { after } from "next/server";

type CategoryRow = { id: string; name_fil: string; name_en: string; slug: string };
type EntryRow = { id: string; question_fil: string; question_en: string; answer_fil: string; answer_en: string };
type ArticleRow = { id: string; title_fil: string; title_en: string; body_fil: object; body_en: object };

export default async function KbCategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await getRequestAuthUser();

  if (!user) {
    redirect("/login");
  }

  const appUser = await getRequestAppUser(user.id);
  if (!appUser) {
    redirect("/login");
  }

  const [{ data: category }, t, tCrumbs, locale, flags] = await Promise.all([
    supabase
      .from("kb_categories")
      .select("id, name_fil, name_en, slug")
      .eq("slug", slug)
      .maybeSingle<CategoryRow>(),
    getTranslations("kb"),
    getTranslations("breadcrumbs"),
    getLocale(),
    getRequestFeatureFlags(),
  ]);

  if (!category) {
    notFound();
  }

  const [{ data: entries }, { data: articles }] = await Promise.all([
    withVisible(
      supabase
        .from("kb_entries")
        .select("id, question_fil, question_en, answer_fil, answer_en")
        .eq("category_id", category.id)
        .eq("status", "published"),
    ).returns<EntryRow[]>(),
    flags.kb_articles
      ? withVisible(
          supabase
            .from("kb_articles")
            .select("id, title_fil, title_en, body_fil, body_en")
            .eq("category_id", category.id)
            .eq("status", "published"),
        ).returns<ArticleRow[]>()
      : Promise.resolve({ data: [] as ArticleRow[] }),
    // Best-effort: visiting a published category satisfies the "visit a KB
    // category" onboarding step. Runs alongside the reads above so it adds
    // no extra round trip to the render — and only until the step is done:
    // the RPC UPDATEs users unconditionally, the most-read table.
    parseOnboardingProgress(appUser.onboarding_progress).kb
      ? Promise.resolve(null)
      : supabase.rpc("rpc_onboarding_complete_step", { p_step: "kb" }),
  ]);

  const entryRows = entries ?? [];
  const articleRows = articles ?? [];

  // Best-effort analytics: every published article shown on this category
  // page counts as viewed (articles render collapsed but are already
  // delivered to the client). Sent after the response, so it never delays
  // the page render.
  after(() =>
    Promise.all(
      articleRows.map((article) =>
        supabase.rpc("rpc_track_event", {
          p_event_name: "kb.article_viewed",
          p_properties: { article_id: article.id, category_id: category.id },
        }),
      ),
    ),
  );
  const isEmpty = entryRows.length === 0 && articleRows.length === 0;

  const style = COLLECTION_STYLE[kbCollection(category.slug).id];
  const itemClass = `group scroll-mt-24 rounded-2xl border border-ink/10 bg-surface target:border-primary open:border-2 ${style.open}`;
  const summaryClass = "flex min-h-11 cursor-pointer list-none items-center gap-3 p-4 font-semibold text-ink sm:p-5 sm:text-lg [&::-webkit-details-marker]:hidden";
  const chevron = <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-ink/60 motion-safe:transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>;
  const qBadge = <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${style.badge}`}>Q</span>;

  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 content-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-10">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col items-start gap-3">
          <Breadcrumbs
            items={[
              { label: tCrumbs("home"), href: "/home" },
              { label: t("browseHeading"), href: "/kb" },
              { label: kbTopicTitle(locale === "en" ? category.name_en : category.name_fil) },
            ]}
          />
          <p className={`rounded-full border bg-surface px-3 py-1 text-sm font-semibold ${style.chip}`}>{kbTopicIdentity(category.slug, locale)}</p>
          <h1 className="break-words text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {kbTopicTitle(locale === "en" ? category.name_en : category.name_fil)}
          </h1>
          {entryRows.length > 0 ? <p className="text-sm text-ink/75">{t("questionCount", { count: entryRows.length })}</p> : null}
        </div>

        {isEmpty ? (
          <EmptyState message={t("categoryEmpty")} actionLabel={t("tryChatCta")} actionHref="/chat" />
        ) : (
          <div className="flex flex-col gap-6">
            {entryRows.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {entryRows.map((entry) => (
                  <li key={entry.id}>
                    <details id={`entry-${entry.id}`} className={itemClass}>
                      <summary className={summaryClass}>
                        {qBadge}
                        <span className="min-w-0 flex-1 break-words">{locale === "en" ? entry.question_en : entry.question_fil}</span>
                        {chevron}
                      </summary>
                      <p className="px-4 pb-5 text-base leading-relaxed text-ink/85 sm:pl-[4.25rem] sm:pr-6 sm:text-lg">
                        {locale === "en" ? entry.answer_en : entry.answer_fil}
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
            ) : null}

            {articleRows.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {articleRows.map((article) => (
                  <li key={article.id}>
                    <details id={`article-${article.id}`} className={itemClass}>
                      <summary className={summaryClass}>
                        <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${style.badge}`}><NavIcon id="kb" className="h-4 w-4" /></span>
                        <span className="min-w-0 flex-1 break-words">{locale === "en" ? article.title_en : article.title_fil}</span>
                        {chevron}
                      </summary>
                      <div className="px-4 pb-5 sm:pl-[4.25rem] sm:pr-6 sm:text-lg">
                        <ArticleViewer content={locale === "en" ? article.body_en : article.body_fil} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-3 lg:sticky lg:top-28 lg:self-start lg:pt-24">
        <Link prefetch={false} href="/chat"
          className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-on-primary shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:flex-col lg:items-start">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-on-primary/15"><NavIcon id="chat" /></span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="font-semibold sm:text-lg">{t("stillUnsureTitle")}</span>
            <span className="text-sm">{t("stillUnsureBody")}</span>
          </span>
        </Link>
        <Link prefetch={false} href="/kb" className="flex min-h-11 items-center rounded-2xl border border-ink/10 bg-surface px-4 py-3 font-medium text-ink hover:border-ink/25">
          <span aria-hidden="true" className="mr-2">←</span>{t("allTopics")}
        </Link>
      </aside>
    </div>
  );
}
