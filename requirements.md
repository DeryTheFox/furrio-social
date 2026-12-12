# Furrio product requirements

## Post action menu

- Every post exposes a three-dot overflow menu.
- The overflow menu includes **Share post** for all posts and copies the current post URL context.
- A post created by the signed-in member also shows **Edit post** and **Delete post** in that same overflow menu.
- Edit and delete remain owner-checked in the server procedures; the UI must not expose those actions for another member's post.
- The primary post action row must not duplicate the share action.

## Existing product scope

Furrio is a furry-community social platform with Home, Explore, and Profile sections; creator profiles; text, image, and video posts; likes, comments, follows, hashtags; Auth0 authentication; and durable account/post management.
