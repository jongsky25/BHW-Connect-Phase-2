import { getLocale, getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { InitialAvatar, TimeAgo } from "@/components/forum/forum-meta";
import { ReplyForm } from "@/components/forum/reply-form";
import type { ForumPost } from "@/lib/forum/types";
import { createClient } from "@/lib/supabase/server";
import { getRequestAppUser, getRequestAuthUser, getRequestFeatureFlags } from "@/lib/supabase/request";

type ThreadDetailRow = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  author_full_name: string;
  status: "visible" | "hidden";
  created_at: string;
  forum_categories: { name_fil: string; name_en: string } | null;
};

export default async function ForumThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const flags = await getRequestFeatureFlags();

  if (!flags.forum) {
    redirect("/home");
  }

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

  const t = await getTranslations("forum");
  const tCrumbs = await getTranslations("breadcrumbs");
  const locale = await getLocale();

  // hidden_at is deliberately not filtered here: a moderator-hidden thread
  // stays reachable by its own author or an admin (forum_threads_visibility,
  // RFT C1), rendering the notice below instead of a 404 — INC-13's existing
  // moderation UX, unchanged. archived_at has no such carve-out: an archived
  // thread is retired, so it 404s here the same as everywhere else.
  const { data: thread } = await supabase
    .from("forum_threads")
    .select("id, title, body, tags, author_full_name, status, created_at, forum_categories(name_fil, name_en)")
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle<ThreadDetailRow>();

  if (!thread) {
    notFound();
  }

  const { data: posts } = await supabase
    .from("forum_posts")
    .select("id, thread_id, author_user_id, author_full_name, author_username, body, status, hidden_reason, created_at")
    .eq("thread_id", id)
    .eq("status", "visible")
    .order("created_at", { ascending: true })
    .returns<ForumPost[]>();

  const rows = posts ?? [];

  const now = new Date().getTime();
  const categoryName = thread.forum_categories
    ? locale === "en" ? thread.forum_categories.name_en : thread.forum_categories.name_fil
    : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:py-10">
      <Breadcrumbs
        items={[
          { label: tCrumbs("home"), href: "/home" },
          { label: t("heading"), href: "/forum" },
          { label: thread.title },
        ]}
      />
      <article className="flex flex-col gap-4 rounded-3xl border-2 border-primary/70 bg-surface p-5 sm:p-7">
        {thread.status === "hidden" ? (
          <p role="status" className="rounded-xl bg-warning/10 px-3 py-2 text-sm text-ink">
            {t("threadHiddenNotice")}
          </p>
        ) : null}
        {categoryName ? (
          <p className="self-start rounded-full border border-secondary/50 px-3 py-0.5 text-sm font-semibold text-secondary">{categoryName}</p>
        ) : null}
        <h1 className="break-words text-2xl font-bold tracking-tight text-ink sm:text-3xl">{thread.title}</h1>
        <div className="flex items-center gap-3">
          <InitialAvatar name={thread.author_full_name} />
          <div className="flex flex-col">
            <span className="font-semibold text-ink">{thread.author_full_name}</span>
            <span className="text-sm text-ink/75"><TimeAgo iso={thread.created_at} locale={locale} now={now} /></span>
          </div>
        </div>
        <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-ink sm:text-lg">{thread.body}</p>
        {thread.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {thread.tags.map((tagValue) => (
              <span key={tagValue} className="rounded-full bg-ink/5 px-2.5 py-0.5 text-sm text-ink/80">
                #{tagValue}
              </span>
            ))}
          </div>
        ) : null}
      </article>

      <section aria-labelledby="forum-replies-heading" className="flex flex-col gap-4">
        <h2 id="forum-replies-heading" className="text-xl font-bold text-ink">
          {t("repliesHeading")}{rows.length > 0 ? <span className="font-normal text-ink/75"> · {rows.length}</span> : null}
        </h2>
        {rows.length === 0 ? (
          <p className="text-ink/75">{t("noReplies")}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((post) => (
              <li key={post.id} className="flex gap-3">
                <InitialAvatar name={post.author_full_name} size="sm" />
                <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-ink/10 bg-surface px-4 py-3">
                  <p className="text-sm">
                    <span className="font-semibold text-ink">{post.author_full_name}</span>
                    <span className="text-ink/75"> · <TimeAgo iso={post.created_at} locale={locale} now={now} /></span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed text-ink">{post.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ReplyForm threadId={thread.id} />
    </div>
  );
}
