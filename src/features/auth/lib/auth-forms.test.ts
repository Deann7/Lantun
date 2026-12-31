import { describe, expect, it } from "vitest";

import { credentialsSchema, safeNextPath, signUpSchema } from "./auth-forms";

describe("safeNextPath", () => {
  it("keeps same-site paths and rejects anything that could leave the site", () => {
    expect(safeNextPath("/therapist", "/home")).toBe("/therapist");
    expect(safeNextPath("https://evil.example", "/home")).toBe("/home");
    expect(safeNextPath("//evil.example", "/home")).toBe("/home");
    expect(safeNextPath("/\\evil", "/home")).toBe("/home");
    expect(safeNextPath(null, "/home")).toBe("/home");
  });
});

describe("auth forms", () => {
  it("validates credentials", () => {
    expect(
      credentialsSchema.safeParse({ email: "a@b.id", password: "12345678" }).success,
    ).toBe(true);
    expect(
      credentialsSchema.safeParse({ email: "nope", password: "12345678" }).success,
    ).toBe(false);
    expect(
      credentialsSchema.safeParse({ email: "a@b.id", password: "short" }).success,
    ).toBe(false);
  });

  it("only allows the two known roles on sign-up", () => {
    const base = { email: "a@b.id", password: "12345678", displayName: "" };
    expect(signUpSchema.safeParse({ ...base, role: "therapist" }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...base, role: "admin" }).success).toBe(false);
  });
});
