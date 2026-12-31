import { z } from "zod";

export const SECTIONS = ["cerita", "ilmu"] as const;
export type Section = (typeof SECTIONS)[number];

export const REPORT_REASONS = [
  "spam",
  "kasar",
  "info_medis_menyesatkan",
  "data_pribadi",
  "lainnya",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const TITLE_MIN = 5;
export const TITLE_MAX = 120;
export const BODY_MIN = 20;
export const BODY_MAX = 4000;
export const REPLY_MAX = 1000;

const LINK_PATTERN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|id|net|org|co|io|me|ly)\b)/i;

export function containsLink(text: string): boolean {
  return LINK_PATTERN.test(text);
}

export const GUIDELINES = ["names", "hospital", "medical"] as const;
export type Guideline = (typeof GUIDELINES)[number];

export type PostErrorKey = "title" | "body" | "link" | "checklist";

export interface PostDraft {
  section: Section;
  title: string;
  body: string;
  checked: readonly Guideline[];
}

/** Returns the keys of every rule the draft breaks; empty means it can be sent. */
export function validatePostDraft(draft: PostDraft): PostErrorKey[] {
  const errors: PostErrorKey[] = [];
  const title = draft.title.trim();
  const body = draft.body.trim();
  if (title.length < TITLE_MIN || title.length > TITLE_MAX) errors.push("title");
  if (body.length < BODY_MIN || body.length > BODY_MAX) errors.push("body");
  if (containsLink(title) || containsLink(body)) errors.push("link");
  if (!GUIDELINES.every((g) => draft.checked.includes(g))) errors.push("checklist");
  return errors;
}

export function validateReply(body: string): "ok" | "length" | "link" {
  const text = body.trim();
  if (text.length < 1 || text.length > REPLY_MAX) return "length";
  if (containsLink(text)) return "link";
  return "ok";
}

export const sectionSchema = z.enum(SECTIONS);
