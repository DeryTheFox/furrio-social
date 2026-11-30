export const ACCOUNT_DELETION_CONFIRMATION = "DELETE";

export function isDeleteAccountConfirmation(value: unknown): value is typeof ACCOUNT_DELETION_CONFIRMATION {
  return value === ACCOUNT_DELETION_CONFIRMATION;
}

export function getAccountDeletionOrder() {
  return [
    "userIdentities",
    "likes",
    "comments",
    "follows",
    "postHashtags",
    "posts",
    "profiles",
    "users",
  ] as const;
}
