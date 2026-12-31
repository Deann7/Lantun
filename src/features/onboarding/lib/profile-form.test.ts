import { describe, expect, it } from "vitest";

import { createProfileFormSchema, parseBirthYear, screeningPassed } from "./profile-form";

describe("screening", () => {
  it("does not block on 'sometimes' but flags a clear 'not yet'", () => {
    expect(screeningPassed(["yes", "sometimes"])).toBe(true);
    expect(screeningPassed(["yes", "no"])).toBe(false);
    expect(screeningPassed([])).toBe(false);
  });
});

describe("profile form", () => {
  const schema = createProfileFormSchema(2026);

  it("accepts an alias with an optional, plausible birth year", () => {
    expect(schema.safeParse({ alias: "Bu Rina", birthYear: "" }).success).toBe(true);
    expect(schema.safeParse({ alias: "Bu Rina", birthYear: "1955" }).success).toBe(true);
  });

  it("rejects an empty alias and implausible years", () => {
    expect(schema.safeParse({ alias: "  ", birthYear: "" }).success).toBe(false);
    expect(schema.safeParse({ alias: "Rina", birthYear: "1800" }).success).toBe(false);
    expect(schema.safeParse({ alias: "Rina", birthYear: "2030" }).success).toBe(false);
    expect(schema.safeParse({ alias: "Rina", birthYear: "abc" }).success).toBe(false);
  });

  it("parses the birth year", () => {
    expect(parseBirthYear("")).toBeNull();
    expect(parseBirthYear("1955")).toBe(1955);
  });
});
