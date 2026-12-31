import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/core/supabase/server";

import { saveContentAction, setContentStatusAction } from "../admin-actions";
import { CONTENT_TYPES } from "../lib/library";
import { CoverUpload } from "./cover-upload";
import { fieldClass } from "./field-class";

interface AdminItem {
  id: string;
  slug: string;
  content_type: string;
  category_slug: string;
  title: string;
  summary: string;
  body: string;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  image_credit: string | null;
  video_url: string | null;
  video_provider: string | null;
  transcript: string | null;
  source_name: string | null;
  source_url: string | null;
  author_name: string | null;
  keywords: string[];
  status: string;
  clinical_review_status: string;
}

const STATUSES = ["draft", "published", "archived"] as const;
const REVIEW = ["unreviewed", "in_review", "approved"] as const;
const PROVIDERS = ["", "youtube", "vimeo", "file", "other"] as const;

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1 text-sm font-bold">
      {label}
      {children}
      {hint ? <span className="block text-xs font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

async function ContentForm({
  item,
  categories,
}: {
  item?: AdminItem;
  categories: { slug: string; label: string }[];
}) {
  const t = await getTranslations("contentAdmin");
  const tl = await getTranslations("library");

  return (
    <form action={saveContentAction} className="space-y-3">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("title")}>
          <input name="title" required minLength={5} maxLength={140} defaultValue={item?.title} className={fieldClass} />
        </Field>
        <Field label={t("slug")} hint={t("slugHint")}>
          <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} defaultValue={item?.slug} className={fieldClass} />
        </Field>
        <Field label={t("type")}>
          <select name="content_type" defaultValue={item?.content_type ?? "artikel"} className={fieldClass}>
            {CONTENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {tl(`type.${type}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("category")}>
          <select name="category_slug" defaultValue={item?.category_slug} className={fieldClass}>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("summary")}>
        <textarea name="summary" required minLength={10} maxLength={300} rows={2} defaultValue={item?.summary} className={fieldClass} />
      </Field>
      <Field label={t("body")} hint={t("bodyHint")}>
        <textarea name="body" rows={8} defaultValue={item?.body} className={fieldClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1 text-sm font-bold">
          {t("cover")}
          <CoverUpload defaultValue={item?.cover_image_url ?? ""} />
        </div>
        <div className="space-y-3">
          <Field label={t("coverAlt")} hint={t("coverAltHint")}>
            <input name="cover_image_alt" maxLength={200} defaultValue={item?.cover_image_alt ?? ""} className={fieldClass} />
          </Field>
          <Field label={t("imageCredit")}>
            <input name="image_credit" maxLength={200} defaultValue={item?.image_credit ?? ""} className={fieldClass} />
          </Field>
        </div>
        <Field label={t("videoUrl")}>
          <input name="video_url" type="url" placeholder="https://" defaultValue={item?.video_url ?? ""} className={fieldClass} />
        </Field>
        <Field label={t("videoProvider")}>
          <select name="video_provider" defaultValue={item?.video_provider ?? ""} className={fieldClass}>
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {p === "" ? "–" : p}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("sourceName")}>
          <input name="source_name" maxLength={120} defaultValue={item?.source_name ?? ""} className={fieldClass} />
        </Field>
        <Field label={t("sourceUrl")}>
          <input name="source_url" type="url" placeholder="https://" defaultValue={item?.source_url ?? ""} className={fieldClass} />
        </Field>
        <Field label={t("author")}>
          <input name="author_name" maxLength={120} defaultValue={item?.author_name ?? ""} className={fieldClass} />
        </Field>
        <Field label={t("keywords")} hint={t("keywordsHint")}>
          <input name="keywords" defaultValue={item?.keywords.join(", ") ?? ""} className={fieldClass} />
        </Field>
        <Field label={t("status")}>
          <select name="status" defaultValue={item?.status ?? "draft"} className={fieldClass}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("review")} hint={t("reviewHint")}>
          <select name="clinical_review_status" defaultValue={item?.clinical_review_status ?? "unreviewed"} className={fieldClass}>
            {REVIEW.map((s) => (
              <option key={s} value={s}>
                {t(`reviews.${s}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("transcript")}>
        <textarea name="transcript" rows={3} defaultValue={item?.transcript ?? ""} className={fieldClass} />
      </Field>
      <Button type="submit" className="h-12">
        {item ? t("save") : t("create")}
      </Button>
    </form>
  );
}

/** Admin-only screen to write, preview, publish, edit and archive library content. */
export async function ContentAdmin() {
  const t = await getTranslations("contentAdmin");
  const tc = await getTranslations("community");
  if (!isSupabaseConfigured()) {
    return <p className="text-lg font-semibold">{tc("admin.notConfigured")}</p>;
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=${encodeURIComponent("/admin/konten")}`);
  const admin = await supabase.rpc("is_app_admin");
  if (!admin.data) return <p className="text-lg font-semibold">{tc("admin.notAdmin")}</p>;

  const [items, categories] = await Promise.all([
    supabase.from("community_content").select("*").order("updated_at", { ascending: false }),
    supabase.from("content_categories").select("slug, label").order("sort_order"),
  ]);
  if (items.error || categories.error) {
    return <p role="alert" className="font-bold">{t("migrationNeeded")}</p>;
  }

  return (
    <div className="space-y-8">
      <details className="rounded-2xl border border-border bg-card p-4">
        <summary className="min-h-11 cursor-pointer py-2 text-lg font-bold">{t("newItem")}</summary>
        <div className="mt-3">
          <ContentForm categories={categories.data} />
        </div>
      </details>

      <section className="space-y-3" aria-labelledby="content-list">
        <h2 id="content-list" className="text-xl font-extrabold">
          {t("list")}
        </h2>
        {items.data.length === 0 ? <p className="text-muted-foreground">{t("empty")}</p> : null}
        <ul className="space-y-3">
          {items.data.map((item) => (
            <li key={item.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-lg font-bold">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.content_type} · {t(`statuses.${item.status as "draft"}`)} ·{" "}
                    {t(`reviews.${item.clinical_review_status as "unreviewed"}`)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.filter((s) => s !== item.status).map((status) => (
                    <form key={status} action={setContentStatusAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="status" value={status} />
                      <Button type="submit" variant="outline" className="h-11">
                        {t(`to.${status}`)}
                      </Button>
                    </form>
                  ))}
                </div>
              </div>
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer py-2 font-bold">{t("edit")}</summary>
                <div className="mt-2">
                  <ContentForm item={item} categories={categories.data} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
