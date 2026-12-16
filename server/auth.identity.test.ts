import { describe, expect, it } from "vitest";
import { chooseAuth0UserMatch, normalizeAuthEmail } from "./db";
import { getAuth0IdentityClaims } from "./_core/context";

describe("Auth0 identity consolidation", () => {
  it("normalizes email addresses before matching provider identities", () => {
    expect(normalizeAuthEmail("  D3RY@Example.COM ")).toBe("d3ry@example.com");
  });

  it("does not create an email link from an empty claim", () => {
    expect(normalizeAuthEmail("   ")).toBeNull();
    expect(normalizeAuthEmail(null)).toBeNull();
  });

  it("reuses the existing provider account before considering email", () => {
    const existing = { id: 42 };
    expect(chooseAuth0UserMatch({ providerIdentity: existing, verifiedEmail: { id: 7 } })).toBe(existing);
  });

  it("links provider identities through one verified email fallback", () => {
    const canonical = { id: 42 };
    expect(chooseAuth0UserMatch({ verifiedEmail: canonical })).toBe(canonical);
  });

  it("does not select an account for an unverified email claim", () => {
    expect(chooseAuth0UserMatch({})).toBeUndefined();
  });

  it("keeps the provider subject stable when email claims are missing or changed", () => {
    const known = { id: 42 };
    expect(chooseAuth0UserMatch({ providerIdentity: known, verifiedEmail: { id: 99 } })).toBe(known);
    expect(getAuth0IdentityClaims({ sub: "google-oauth2|same-sub" }, { sub: "google-oauth2|same-sub" })?.subject).toBe("google-oauth2|same-sub");
    expect(getAuth0IdentityClaims({ sub: "google-oauth2|same-sub" }, { sub: "google-oauth2|other-sub" })).toBeNull();
  });
});
