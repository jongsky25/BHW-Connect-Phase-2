"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inputClass } from "@/components/admin/form-field";
import { PreviewNote } from "@/components/preview/preview-note";
import { usePreview } from "@/components/preview/preview-provider";
import { mapForumRpcError } from "@/lib/forum/error-messages";
import { createClient } from "@/lib/supabase/client";

type Props = {
  threadId: string;
};

export function ReplyForm({ threadId }: Props) {
  const t = useTranslations("forum");
  const router = useRouter();
  const isPreview = usePreview();
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("rpc_forum_post_create", {
        p_thread_id: threadId,
        p_body: body.trim(),
      });

      if (rpcError) {
        setError(t(mapForumRpcError(rpcError.message)));
        return;
      }

      setBody("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-ink/10 bg-surface p-4 sm:p-5">
      <label htmlFor="forum-reply-body" className="font-semibold text-ink">
        {t("replyLabel")}
      </label>
      <textarea
        id="forum-reply-body"
        className={`${inputClass} min-h-[80px]`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={isPreview}
        required
      />
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading || isPreview}
        className="min-h-11 self-end rounded-xl bg-primary px-5 font-semibold text-on-primary disabled:opacity-60"
      >
        {loading ? t("posting") : t("postReplyAction")}
      </button>
      {isPreview ? <PreviewNote /> : null}
    </form>
  );
}
