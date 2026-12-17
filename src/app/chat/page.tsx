import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ChatGuide } from "@/components/chat/chat-guide";
import { NavIcon } from "@/components/nav/nav-icon";
import { getRequestAppUser, getRequestAuthUser } from "@/lib/supabase/request";

export default async function ChatPage() {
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

  const t = await getTranslations("chat");
  const tCrumbs = await getTranslations("breadcrumbs");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-4 sm:px-6 sm:pt-6">
      <Breadcrumbs items={[{ label: tCrumbs("home"), href: "/home" }, { label: t("heading") }]} />
      <div className="mt-3 flex items-center gap-3">
        <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary">
          <NavIcon id="chat" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{t("heading")}</h1>
          <p className="hidden text-sm text-ink/75 sm:block">{t("intro")}</p>
        </div>
      </div>
      <ChatGuide />
    </div>
  );
}
