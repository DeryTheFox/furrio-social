import { describe, expect, it } from "vitest";
import { getAccountDeletionOrder, isDeleteAccountConfirmation } from "./accountDeletion";

describe("account deletion safeguards", () => {
  it("accepts only the exact DELETE confirmation token", () => {
    expect(isDeleteAccountConfirmation("DELETE")).toBe(true);
    expect(isDeleteAccountConfirmation(" delete ")).toBe(false);
    expect(isDeleteAccountConfirmation("delete")).toBe(false);
    expect(isDeleteAccountConfirmation(DELETE_TOKEN as unknown as string)).toBe(false);
  });

  it("deletes dependent records before the user row", () => {
    expect(getAccountDeletionOrder()).toEqual([
      "userIdentities",
      "likes",
      "comments",
      "follows",
      "postHashtags",
      "posts",
      "profiles",
      "users",
    ]);
  });
});

const DELETE_TOKEN = Symbol("DELETE");
