# Furrio product requirements

## Post action menu

- Every post exposes a three-dot overflow menu.
- The overflow menu includes **Share post** for all posts and copies the current post URL context.
- A post created by the signed-in member also shows **Edit post** and **Delete post** in that same overflow menu.
- Edit and delete remain owner-checked in the server procedures; the UI must not expose those actions for another member's post.
- The primary post action row must not duplicate the share action.

## Existing product scope

Furrio is a furry-community social platform with Home, Explore, and Profile sections; creator profiles; text, image, and video posts; likes, comments, follows, hashtags; Auth0 authentication; and durable account/post management.

## Auth0 account matching and mobile authentication

- Returning Auth0 users must resolve to the existing Furrio account by provider subject first, then by the same normalized verified email for a new Google, Apple, or Auth0 email identity.
- The `userIdentities` table must persist every linked Auth0 provider subject while preserving the canonical local user, profile, posts, likes, comments, and follows.
- Unverified or missing email claims must never link a new provider identity to another account. If a provider subject is already known, incomplete or changed email claims must still resolve to that known account.
- Login and signup must start Auth0 Universal Login directly from the current browser origin, including narrow phone layouts, without a second Furrio credential screen or a preview-to-published-origin handoff.
- Auth0 callback, logout, query-parameter cleanup, touch targets, and redirect single-flight behavior must remain reliable on mobile browsers.
