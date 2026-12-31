import { describe, expect, it } from "vitest";

import { splitSentences } from "./sentences";
import { containsLink, GUIDELINES, validatePostDraft, validateReply } from "./validation";

describe("splitSentences", () => {
  it("splits on terminal punctuation and keeps it", () => {
    expect(
      splitSentences("Pagi ini cerah. Kami berjalan pelan! Apakah Anda siap?"),
    ).toEqual(["Pagi ini cerah.", "Kami berjalan pelan!", "Apakah Anda siap?"]);
  });

  it("treats line breaks as boundaries and drops blanks", () => {
    expect(splitSentences("Satu\n\nDua  \n  Tiga. Empat")).toEqual([
      "Satu",
      "Dua",
      "Tiga.",
      "Empat",
    ]);
  });

  it("returns an empty list for blank text", () => {
    expect(splitSentences("  \n ")).toEqual([]);
  });
});

describe("validatePostDraft", () => {
  const ok = {
    section: "cerita" as const,
    title: "Latihan pagi kami",
    body: "Kami berlatih sepuluh menit setiap pagi bersama.",
    checked: GUIDELINES,
  };

  it("accepts a valid draft", () => {
    expect(validatePostDraft(ok)).toEqual([]);
  });

  it("checks title and body length", () => {
    expect(validatePostDraft({ ...ok, title: "Hai", body: "pendek" })).toEqual([
      "title",
      "body",
    ]);
    expect(validatePostDraft({ ...ok, body: "a".repeat(4001) })).toEqual(["body"]);
  });

  it("requires every guideline to be ticked", () => {
    expect(validatePostDraft({ ...ok, checked: ["names", "hospital"] })).toEqual([
      "checklist",
    ]);
  });

  it("rejects links", () => {
    expect(
      validatePostDraft({ ...ok, body: `${ok.body} lihat https://contoh.id` }),
    ).toEqual(["link"]);
    expect(containsLink("kunjungi www.contoh.co")).toBe(true);
    expect(containsLink("Kami berlatih pagi hari")).toBe(false);
  });
});

describe("validateReply", () => {
  it("enforces 1 to 1000 characters and no links", () => {
    expect(validateReply("Semangat!")).toBe("ok");
    expect(validateReply("  ")).toBe("length");
    expect(validateReply("a".repeat(1001))).toBe("length");
    expect(validateReply("cek http://x.id")).toBe("link");
  });
});
