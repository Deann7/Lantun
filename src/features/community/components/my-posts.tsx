"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth";

import { fetchMyPosts, type MyPost } from "../lib/gateway";
import { LoginPrompt } from "./login-prompt";

type State =
  { status: "loading" } | { status: "error" } | { status: "ok"; posts: MyPost[] };

export function MyPosts() {
  const t = useTranslations("community");
  const { configured, loading, user } = useAuth();
  const [state, setState] = useState<State>({ status: "loading" });
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyPosts(userId)
      .then((posts) => active && setState({ status: "ok", posts }))
      .catch(() => active && setState({ status: "error" }));
    return () => {
      active = false;
    };
  }, [userId]);

  if (!configured) return <p className="text-lg font-semibold">{t("notConfigured")}</p>;
  if (loading) return null;
  if (!user) {
    return <LoginPrompt message={t("loginNeeded")} next="/komunitas/saya" showReadLink />;
  }
  if (state.status === "loading") {
    return (
      <Skeleton role="status" aria-label={t("loading")} className="h-32 rounded-3xl" />
    );
  }
  if (state.status === "error") {
    return (
      <p role="alert" className="text-lg font-semibold">
        {t("error")}
      </p>
    );
  }
  if (state.posts.length === 0) {
    return <p className="text-lg text-muted-foreground">{t("mineEmpty")}</p>;
  }

  return (
    <ul className="space-y-3">
      {state.posts.map((post) => (
        <li
          key={post.id}
          className="space-y-2 rounded-3xl border border-border bg-card p-4"
        >
          <h2 className="text-xl leading-snug font-extrabold text-balance">
            {post.title}
          </h2>
          <p className="text-base font-bold">{t(`status.${post.status}`)}</p>
          {post.status === "rejected" && post.reject_reason ? (
            <p className="text-base text-muted-foreground">
              {t("rejectReason", { reason: post.reject_reason })}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
