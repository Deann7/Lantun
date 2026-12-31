import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/core/supabase/server";

import { moderateAction } from "../admin-actions";
import { fieldClass } from "./field-class";

type Client = Awaited<ReturnType<typeof createClient>>;

interface QueueItem {
  kind: "post" | "reply";
  id: string;
  title: string | null;
  body: string;
  alias: string;
  section: string | null;
  reportReason: string | null;
}

async function loadQueue(supabase: Client): Promise<QueueItem[]> {
  const [posts, replies, reports] = await Promise.all([
    supabase
      .from("community_posts")
      .select("id, section, title, body, author_alias")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(50),
    supabase
      .from("community_replies")
      .select("id, body, author_alias")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(50),
    supabase
      .from("community_reports")
      .select("post_id, reply_id, reason")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const items: QueueItem[] = [
    ...(posts.data ?? []).map((p) => ({
      kind: "post" as const,
      id: p.id,
      title: p.title,
      body: p.body,
      alias: p.author_alias ?? "",
      section: p.section,
      reportReason: null,
    })),
    ...(replies.data ?? []).map((r) => ({
      kind: "reply" as const,
      id: r.id,
      title: null,
      body: r.body,
      alias: r.author_alias ?? "",
      section: null,
      reportReason: null,
    })),
  ];

  const postIds = [
    ...new Set((reports.data ?? []).flatMap((r) => (r.post_id ? [r.post_id] : []))),
  ];
  const replyIds = [
    ...new Set((reports.data ?? []).flatMap((r) => (r.reply_id ? [r.reply_id] : []))),
  ];
  const [reportedPosts, reportedReplies] = await Promise.all([
    postIds.length
      ? supabase
          .from("community_posts")
          .select("id, section, title, body, author_alias")
          .in("id", postIds)
      : Promise.resolve({ data: [] }),
    replyIds.length
      ? supabase
          .from("community_replies")
          .select("id, body, author_alias")
          .in("id", replyIds)
      : Promise.resolve({ data: [] }),
  ]);

  for (const report of reports.data ?? []) {
    const post = reportedPosts.data?.find((p) => p.id === report.post_id);
    if (post) {
      items.push({
        kind: "post",
        id: post.id,
        title: post.title,
        body: post.body,
        alias: post.author_alias ?? "",
        section: post.section,
        reportReason: report.reason,
      });
      continue;
    }
    const reply = reportedReplies.data?.find((r) => r.id === report.reply_id);
    if (reply) {
      items.push({
        kind: "reply",
        id: reply.id,
        title: null,
        body: reply.body,
        alias: reply.author_alias ?? "",
        section: null,
        reportReason: report.reason,
      });
    }
  }
  return items;
}

export async function ModerationQueue() {
  const t = await getTranslations("community");
  if (!isSupabaseConfigured()) {
    return <p className="text-lg font-semibold">{t("admin.notConfigured")}</p>;
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=${encodeURIComponent("/admin/moderasi")}`);

  const admin = await supabase.rpc("is_app_admin");
  if (!admin.data) {
    return <p className="text-lg font-semibold">{t("admin.notAdmin")}</p>;
  }

  const items = await loadQueue(supabase);
  if (items.length === 0) {
    return <p className="text-lg text-muted-foreground">{t("admin.none")}</p>;
  }

  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li
          key={`${item.kind}-${item.id}-${item.reportReason ?? "new"}`}
          className="space-y-3 rounded-2xl border border-border bg-card p-4"
        >
          <p className="text-sm font-bold text-muted-foreground">
            {item.kind === "post" ? t("admin.posts") : t("admin.replies")}
            {item.reportReason
              ? ` · ${t("admin.reported", {
                  reason: t(`reasons.${item.reportReason as "spam"}`),
                })}`
              : ""}
          </p>
          {item.title ? <h2 className="text-xl font-extrabold">{item.title}</h2> : null}
          <p className="text-base leading-relaxed whitespace-pre-wrap">{item.body}</p>
          <p className="text-sm text-muted-foreground">
            {t("admin.by", { alias: item.alias })}
            {item.section ? ` · ${t("admin.section", { section: item.section })}` : ""}
          </p>
          <form action={moderateAction} className="space-y-3">
            <input type="hidden" name="kind" value={item.kind} />
            <input type="hidden" name="id" value={item.id} />
            <label className="block space-y-1 text-sm font-bold">
              {t("admin.reasonLabel")}
              <input name="reason" maxLength={300} className={fieldClass} />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                name="action"
                value="publish"
                variant="pressable"
                className="h-14 tap-target px-6 text-base"
              >
                {t("admin.publish")}
              </Button>
              <Button
                type="submit"
                name="action"
                value="reject"
                variant="outline"
                className="h-14 tap-target px-6 text-base"
              >
                {t("admin.reject")}
              </Button>
              <Button
                type="submit"
                name="action"
                value="hide"
                variant="ghost"
                className="h-14 tap-target px-6 text-base"
              >
                {t("admin.hide")}
              </Button>
            </div>
          </form>
        </li>
      ))}
    </ul>
  );
}
