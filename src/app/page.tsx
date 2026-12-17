import { useTranslations } from "next-intl";
import Link from "next/link";
import { NavIcon } from "@/components/nav/nav-icon";

// The public landing page. Signed-in visitors never see it: middleware sends
// them to /home.
export default function Home() {
  const t = useTranslations("home");
  const features = [
    { icon: "courses", title: t("learnTitle"), body: t("learnBody"), tint: "bg-primary/10 text-primary-text" },
    { icon: "chat", title: t("askTitle"), body: t("askBody"), tint: "bg-secondary/10 text-secondary" },
    { icon: "settings", title: t("readTitle"), body: t("readBody"), tint: "bg-celebration/30 text-ink" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-12 px-4 py-10 sm:px-6 lg:gap-16 lg:py-16">
      <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <p className="rounded-full border border-secondary/30 bg-surface px-3 py-1.5 text-sm font-semibold text-secondary">{t("badge")}</p>
          <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight text-ink [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">
            {t("heading")}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-ink/80">{t("body")}</p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
            <Link
              prefetch={false}
              href="/login"
              className="inline-flex min-h-14 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-7 text-lg font-semibold text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t("loginCta")}
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <p className="text-sm text-ink/75">{t("loginHint")}</p>
          </div>
        </div>

        {/* A picture of the app, not working controls. */}
        <div aria-hidden="true" className="relative hidden min-h-[26rem] sm:block">
          <div className="absolute inset-y-6 left-10 right-0 rounded-[2rem] bg-primary/10" />
          <div className="absolute right-0 top-0 flex w-72 flex-col gap-2.5 rounded-2xl border border-ink/10 bg-surface p-4 shadow-xl">
            <span className="flex items-center gap-2 text-sm font-semibold text-secondary">
              <NavIcon id="chat" className="h-4 w-4" /> Chat Guide
            </span>
            <span className="self-end rounded-2xl rounded-br-sm bg-ink/5 px-3.5 py-2.5 text-sm">{t("previewChatQuestion")}</span>
            <span className="max-w-[15rem] rounded-2xl rounded-bl-sm bg-secondary/10 px-3.5 py-2.5 text-sm">{t("previewChatAnswer")}</span>
          </div>
          <div className="absolute bottom-6 left-0 flex w-80 flex-col gap-4 rounded-2xl border border-ink/10 bg-surface p-5 shadow-xl">
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 100 100" className="h-20 w-20 -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" className="stroke-ink/10" />
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" strokeLinecap="round" strokeDasharray="264" strokeDashoffset="74" className="stroke-primary" />
              </svg>
              <span className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-primary-text">{t("previewTraining")}</span>
                <span className="text-lg font-bold">BHW Reference Manual</span>
              </span>
            </div>
            <span className="rounded-xl bg-primary py-2.5 text-center text-sm font-semibold text-on-primary">{t("previewContinue")}</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="landing-features" className="flex flex-col gap-4">
        <h2 id="landing-features" className="sr-only">{t("featuresHeading")}</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <li key={feature.icon} className="flex gap-4 rounded-2xl border border-ink/10 bg-surface p-5 sm:p-6">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${feature.tint}`}>
                <NavIcon id={feature.icon} />
              </span>
              <span className="flex min-w-0 flex-col gap-1.5">
                <span className="text-lg font-semibold">{feature.title}</span>
                <span className="leading-relaxed text-ink/75">{feature.body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
