import { describe, expect, it } from "vitest";

import { phrases } from "@/content";

import en from "./messages/en.json";
import id from "./messages/id.json";

function flatten(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value === "string") return { [prefix]: value };
  return Object.entries(value as Record<string, unknown>).reduce<Record<string, string>>(
    (acc, [key, child]) => ({
      ...acc,
      ...flatten(child, prefix ? `${prefix}.${key}` : key),
    }),
    {},
  );
}

const idFlat = flatten(id);
const enFlat = flatten(en);

describe("messages", () => {
  it("has the same keys in Indonesian and English, none empty", () => {
    expect(Object.keys(enFlat).sort()).toEqual(Object.keys(idFlat).sort());
    expect(
      Object.values({ ...idFlat, ...enFlat }).every((v) => v.trim().length > 0),
    ).toBe(true);
  });

  it("keeps the same placeholders in both languages", () => {
    const placeholders = (text: string) =>
      [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(idFlat)) {
      expect(placeholders(enFlat[key] ?? ""), key).toEqual(
        placeholders(idFlat[key] ?? ""),
      );
    }
  });

  it("never promises a cure or asks for therapist confirmation", () => {
    const everything = [
      ...Object.values(idFlat),
      ...Object.values(enFlat),
      ...phrases.map((p) => p.text),
    ].join("\n");
    expect(everything).not.toMatch(
      /bisa bicara lagi|sembuh|cure|perlu konfirmasi terapis/i,
    );
  });
});
