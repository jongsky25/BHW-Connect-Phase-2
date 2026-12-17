import { collectionIds, kbCollection, kbCollectionTitle, kbTopicContext, kbTopicTitle } from "@/lib/kb/collections";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { COLLECTION_STYLE } from "@/components/kb/collection-style";
import { NavIcon } from "@/components/nav/nav-icon";
import { createClient } from "@/lib/supabase/server";
import { getRequestAppUser, getRequestAuthUser, getRequestFeatureFlags } from "@/lib/supabase/request";

type CategoryRow = {
  name_fil: string;
  name_en: string;
  slug: string;
};

export default async function KbBrowsePage() {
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

  const t = await getTranslations("kb");
  const tCrumbs = await getTranslations("breadcrumbs");
  const locale = await getLocale();
  const flags = await getRequestFeatureFlags();

  const { data: categories } = await supabase
    .from("kb_categories")
    .select("name_fil, name_en, slug")
    .order("sort_order")
    .returns<CategoryRow[]>();

  const rows = categories ?? [];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="flex flex-col gap-2">
          <Breadcrumbs items={[{ label: tCrumbs("home"), href: "/home" }, { label: t("browseHeading") }]} />
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{t("browseHeading")}</h1>
          <p className="text-ink/80 sm:text-lg">{t("browseIntro")}</p>
          <p className="text-sm text-ink/75">{t("collectionHelp")}</p>
          {flags.elearning && <Link prefetch={false} href="/courses" className="inline-flex min-h-11 items-center self-start text-sm underline">{t("openCourses")}</Link>}
        </div>
        <Link prefetch={false} href="/chat"
          className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-on-primary shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-on-primary/15"><NavIcon id="chat" /></span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-semibold sm:text-lg">{t("askChatTitle")}</span>
            <span className="text-sm">{t("askChatBody")}</span>
          </span>
        </Link>
      </div>

      {rows.length === 0 ? (
        <EmptyState message={t("browseEmpty")} actionLabel={t("tryChatCta")} actionHref="/chat" />
      ) : (
        <div className="flex flex-col gap-8">
          {collectionIds.map(id => {
            const topics = rows.filter(category => kbCollection(category.slug).id === id);
            if (!topics.length) return null;
            const style = COLLECTION_STYLE[id];
            return <section key={id} aria-labelledby={`kb-collection-${id}`} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className={`h-7 w-2.5 shrink-0 rounded-full ${style.bar}`} />
                <h2 id={`kb-collection-${id}`} className="text-xl font-bold">{kbCollectionTitle(id, locale)}</h2>
                <span className="shrink-0 whitespace-nowrap text-sm text-ink/75">{t("topicCount", { count: topics.length })}</span>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topics.map(category => {
                  const moduleNumber = kbCollection(category.slug).module;
                  return <li key={category.slug} className="min-w-0">
                    <Link prefetch={false} href={`/kb/${category.slug}`} aria-labelledby={`kb-topic-${category.slug}`}
                      aria-describedby={`kb-context-${category.slug}`}
                      className="flex h-full min-h-11 items-start gap-3 rounded-2xl border border-ink/10 bg-surface p-4 text-ink hover:border-ink/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
                      <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${style.badge}`}>
                        {moduleNumber ?? <NavIcon id="kb" className="h-4 w-4" />}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5 break-words">
                        <span id={`kb-context-${category.slug}`} className="block text-xs text-ink/75">{kbTopicContext(category.slug, locale)}</span>
                        <span id={`kb-topic-${category.slug}`} className="block font-semibold leading-snug" title={locale === "en" ? category.name_en : category.name_fil}>
                          {kbTopicTitle(locale === "en" ? category.name_en : category.name_fil)}
                        </span>
                      </span>
                    </Link>
                  </li>;
                })}
              </ul>
            </section>;
          })}
        </div>
      )}
    </div>
  );
}
