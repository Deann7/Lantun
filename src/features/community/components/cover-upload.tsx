"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { getBrowserClient } from "@/features/auth";

import { fieldClass } from "./field-class";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

/** A URL field plus an upload button that puts the image in the public content bucket (admins only). */
export function CoverUpload({ defaultValue }: { defaultValue: string }) {
  const t = useTranslations("contentAdmin");
  const urlRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error" | "toolarge">(
    "idle",
  );

  async function upload(file: File) {
    const ext = TYPES[file.type];
    if (!ext) return setStatus("error");
    if (file.size > MAX_BYTES) return setStatus("toolarge");
    setStatus("uploading");
    const client = getBrowserClient();
    const path = `covers/${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage
      .from("content-media")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) return setStatus("error");
    const url = client.storage.from("content-media").getPublicUrl(path).data.publicUrl;
    if (urlRef.current) urlRef.current.value = url;
    setStatus("done");
  }

  return (
    <div className="space-y-2">
      <input
        ref={urlRef}
        name="cover_image_url"
        type="url"
        defaultValue={defaultValue}
        placeholder="https://"
        aria-label={t("coverUrl")}
        className={fieldClass}
      />
      <label className="block text-sm font-bold">
        {t("coverUpload")}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="mt-1 block w-full text-base font-normal"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </label>
      <p role="status" aria-live="polite" className="text-sm">
        {status === "uploading" ? t("uploading") : null}
        {status === "done" ? t("uploaded") : null}
        {status === "error" ? t("uploadError") : null}
        {status === "toolarge" ? t("uploadTooLarge") : null}
      </p>
    </div>
  );
}
