import { useTranslations } from "next-intl";
import Link from "next/link";

// `showMyFeedback`: pilot testers who can leave page comments reach their
// own list here, so the floating comment button can stand alone.
export function SiteFooter({ showMyFeedback = false }: { showMyFeedback?: boolean }) {
  const t = useTranslations("footer");
  const tFeedback = useTranslations("spotFeedback");

  return (
    <footer className="border-t border-ink/10 bg-surface">
      <div className={`mx-auto flex max-w-7xl flex-col gap-2 px-4 pt-6 text-sm text-ink/75 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
        // Room for the floating page-comment button, so it never covers these links.
        showMyFeedback ? "pb-24" : "pb-6"
      }`}>
        <span>
          {t("copyright", { year: new Date().getFullYear() })}
          {" · "}
          {t("credit")}
        </span>
        <span className="flex flex-wrap gap-x-6 gap-y-2">
          {showMyFeedback ? (
            <Link prefetch={false} href="/feedback" className="text-ink underline">
              {tFeedback("mine")}
            </Link>
          ) : null}
          <a href="/privacy" className="text-ink underline">
            {t("privacyNotice")}
          </a>
        </span>
      </div>
    </footer>
  );
}
