import { useAuth0 } from "@auth0/auth0-react";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  ArrowUpRight,
  AtSign,
  Bookmark,
  Check,
  Compass,
  Eye,
  Feather,
  Heart,
  Home as HomeIcon,
  ImagePlus,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  PawPrint,
  Plus,
  Search,
  Send,
  Settings2,
  Sparkles,
  Share2,
  Trash2,
  UserRound,
  UsersRound,
  Video,
  X,
} from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { getAuth0RedirectOrigin } from "@/const";

type Section = "Home" | "Explore" | "Profile";

type CreatorProfile = {
  userId: number;
  handle: string;
  displayName: string;
  fursonaName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarKey?: string | null;
  isCreator: boolean;
};

type FurrioPost = {
  id: number;
  mediaType: "text" | "image" | "video";
  imageUrl: string | null;
  imageKey: string | null;
  caption: string | null;
  createdAt: Date | string;
  tags: string[];
  likeCount: number;
  commentCount: number;
  saveCount: number;
  viewCount: number;
  likedByViewer: boolean;
  savedByViewer: boolean;
  author: CreatorProfile;
};

type CreatorCard = CreatorProfile & {
  followerCount: number;
  postCount: number;
  followedByViewer: boolean;
};

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase() || "F";
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatTime(value: Date | string) {
  const difference = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(difference / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function Avatar({ src, label, size = "md" }: { src?: string | null; label: string; size?: "sm" | "md" | "lg" | "xl" }) {
  return (
    <div className={`furrio-avatar furrio-avatar--${size}`} aria-label={`${label}'s avatar`}>
      {src ? <img src={src} alt="" /> : <span>{initials(label)}</span>}
    </div>
  );
}

function LoadingTile({ rows = 3 }: { rows?: number }) {
  return (
    <div className="loading-tile" aria-label="Loading content">
      {Array.from({ length: rows }, (_, index) => <span key={index} />)}
    </div>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <span className="empty-state__mark"><Sparkles size={22} /></span>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}

function FollowButton({ creator, isAuthenticated, onLogin }: { creator: CreatorCard | CreatorProfile; isAuthenticated: boolean; onLogin: () => void }) {
  const utils = trpc.useUtils();
  const follow = trpc.social.toggleFollow.useMutation({
    onSuccess: () => {
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.profile.invalidate();
      toast.success("Your circle has been updated.");
    },
    onError: error => toast.error(error.message),
  });
  const followed = "followedByViewer" in creator && creator.followedByViewer;
  return (
    <button
      className={`follow-button ${followed ? "follow-button--active" : ""}`}
      disabled={follow.isPending}
      onClick={() => (isAuthenticated ? follow.mutate({ userId: creator.userId }) : onLogin())}
    >
      {followed ? <><Check size={14} /> Following</> : <><Plus size={14} /> Follow</>}
    </button>
  );
}

function PostCard({ post, isAuthenticated, onLogin, onTag, onProfile }: { post: FurrioPost; isAuthenticated: boolean; onLogin: () => void; onTag: (tag: string) => void; onProfile: (handle: string) => void }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || "");
  const [comment, setComment] = useState("");
  const [liked, setLiked] = useState(post.likedByViewer);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [saved, setSaved] = useState(post.savedByViewer);
  const [saveCount, setSaveCount] = useState(post.saveCount);
  const [viewCount, setViewCount] = useState(post.viewCount);
  const [likeAnimation, setLikeAnimation] = useState<"like" | "unlike" | "">("");
  const utils = trpc.useUtils();
  const me = trpc.auth.me.useQuery(undefined, { enabled: isAuthenticated });
  const deletePost = trpc.social.deletePost.useMutation({
    onSuccess: () => {
      setDeleteOpen(false);
      setMenuOpen(false);
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.mine.invalidate();
      utils.social.profile.invalidate();
      utils.social.hashtag.invalidate();
      toast.success("Post deleted.");
    },
    onError: error => toast.error(error.message),
  });
  const updatePost = trpc.social.updatePost.useMutation({
    onSuccess: () => {
      setEditOpen(false);
      setMenuOpen(false);
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.mine.invalidate();
      utils.social.profile.invalidate();
      utils.social.hashtag.invalidate();
      toast.success("Post updated.");
    },
    onError: error => toast.error(error.message),
  });
  useEffect(() => {
    setLiked(post.likedByViewer);
    setLikeCount(post.likeCount);
    setSaved(post.savedByViewer);
    setSaveCount(post.saveCount);
    setViewCount(post.viewCount);
  }, [post.likedByViewer, post.likeCount, post.savedByViewer, post.saveCount, post.viewCount]);
  const commentsQuery = trpc.social.comments.useQuery({ postId: post.id }, { enabled: commentsOpen });
  const recordView = trpc.social.recordView.useMutation({
    onSuccess: result => { if (result.recorded) setViewCount(count => count + 1); },
    onError: () => undefined,
  });
  const save = trpc.social.toggleSave.useMutation({
    onMutate: () => {
      const previous = { saved, saveCount };
      const nextSaved = !saved;
      setSaved(nextSaved);
      setSaveCount(count => Math.max(0, count + (nextSaved ? 1 : -1)));
      return previous;
    },
    onSuccess: result => {
      setSaved(result.saved);
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.mine.invalidate();
      utils.social.profile.invalidate();
      utils.social.hashtag.invalidate();
    },
    onError: (error, _input, context) => {
      if (context) { setSaved(context.saved); setSaveCount(context.saveCount); }
      toast.error(error.message);
    },
  });
  useEffect(() => {
    if (isAuthenticated) recordView.mutate({ postId: post.id });
  }, [isAuthenticated, post.id]);
  const like = trpc.social.toggleLike.useMutation({
    onMutate: () => {
      const previous = { liked, likeCount };
      const nextLiked = !liked;
      setLiked(nextLiked);
      setLikeCount(current => Math.max(0, current + (nextLiked ? 1 : -1)));
      setLikeAnimation(nextLiked ? "like" : "unlike");
      return previous;
    },
    onSuccess: result => {
      setLiked(result.liked);
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.mine.invalidate();
      utils.social.profile.invalidate();
      utils.social.hashtag.invalidate();
    },
    onError: (error, _input, context) => {
      if (context) {
        setLiked(context.liked);
        setLikeCount(context.likeCount);
      }
      setLikeAnimation("");
      toast.error(error.message);
    },
  });
  const addComment = trpc.social.addComment.useMutation({
    onSuccess: () => {
      setComment("");
      utils.social.comments.invalidate({ postId: post.id });
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.mine.invalidate();
      utils.social.profile.invalidate();
      utils.social.hashtag.invalidate();
    },
    onError: error => toast.error(error.message),
  });

  const submitComment = (event: FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) return onLogin();
    if (comment.trim()) addComment.mutate({ postId: post.id, body: comment.trim() });
  };
  const isOwner = me.data?.id === post.author.userId;
  const sharePost = async () => {
    setMenuOpen(false);
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Post link copied.");
    } catch {
      toast.message(shareUrl);
    }
  };
  const toggleSaved = () => {
    if (!isAuthenticated) return onLogin();
    save.mutate({ postId: post.id });
  };

  return (
    <>
    <article className="post-card">
      <div className="post-card__header">
        <button className="identity-button" onClick={() => onProfile(post.author.handle)}>
          <Avatar src={post.author.avatarUrl} label={post.author.displayName} size="md" />
          <span>
            <strong>{post.author.displayName}</strong>
            <small>@{post.author.handle} <i>·</i> {formatTime(post.createdAt)}</small>
          </span>
        </button>
        <div className="post-menu"><button className="icon-button" type="button" aria-label="More post options" aria-expanded={menuOpen} aria-haspopup="menu" onClick={() => setMenuOpen(open => !open)}><MoreHorizontal size={19} /></button>{menuOpen && <div className="post-menu__popover" role="menu" aria-label="Post actions">{isOwner && <><button className="post-menu__item" type="button" role="menuitem" onClick={() => { setEditCaption(post.caption || ""); setEditOpen(true); setMenuOpen(false); }}><Pencil size={15} />Edit post</button><button className="post-menu__item post-menu__item--danger" type="button" role="menuitem" onClick={() => { setDeleteOpen(true); setMenuOpen(false); }}><Trash2 size={15} />Delete post</button></>}<button className="post-menu__item" type="button" role="menuitem" onClick={() => void sharePost()}><Share2 size={15} />Share post</button></div>}</div>
      </div>
      {post.mediaType === "image" && post.imageUrl && <div className="post-card__media"><img src={post.imageUrl} alt={post.caption || `Artwork by ${post.author.displayName}`} /></div>}
      {post.mediaType === "video" && post.imageUrl && <div className="post-card__media"><video src={post.imageUrl} controls playsInline preload="metadata" aria-label={post.caption || `Video by ${post.author.displayName}`} /></div>}
      {post.mediaType === "text" && <div className="post-card__text"><Feather size={20} /><p>{post.caption}</p></div>}
      <div className="post-card__actions">
        <button className={`reaction-button ${liked ? "reaction-button--liked" : ""} ${likeAnimation ? `reaction-button--${likeAnimation}` : ""}`} onClick={() => (isAuthenticated ? like.mutate({ postId: post.id }) : onLogin())} disabled={like.isPending} aria-label={liked ? "Unlike post" : "Like post"} aria-pressed={liked}>
          <Heart size={20} fill={liked ? "currentColor" : "none"} />
          <span>{formatCount(likeCount)}</span>
        </button>
        <button className={commentsOpen ? "reaction-button reaction-button--active" : "reaction-button"} onClick={() => setCommentsOpen(open => !open)} aria-label={commentsOpen ? "Hide comments" : "Show comments"} aria-expanded={commentsOpen} aria-controls={`comments-${post.id}`}><MessageCircle size={20} /><span>{formatCount(post.commentCount)}</span></button>
        <button className={`reaction-button ${saved ? "reaction-button--saved" : ""}`} onClick={toggleSaved} aria-label={saved ? "Remove post from saved" : "Save post"} aria-pressed={saved} disabled={save.isPending}><Bookmark size={19} fill={saved ? "currentColor" : "none"} /><span>{formatCount(saveCount)}</span></button>
        <span className="post-view-count" aria-label={`${formatCount(viewCount)} views`}><Eye size={17} /><span>{formatCount(viewCount)}</span></span>
      </div>
      {(post.mediaType !== "text" && (post.caption || post.tags.length > 0)) && <div className="post-card__copy">
        {post.caption && <p><button onClick={() => onProfile(post.author.handle)}>{post.author.displayName}</button>{" "}{post.caption}</p>}
        {post.tags.length > 0 && <div className="tag-row">{post.tags.map(tag => <button key={tag} onClick={() => onTag(tag)}>#{tag}</button>)}</div>}
      </div>}

      <div id={`comments-${post.id}`} className={commentsOpen ? "post-comments post-comments--open" : "post-comments"} aria-label="Post comments">
      <div className="post-comments__heading"><div><span className="eyebrow">Conversation</span><strong>Comments</strong></div><button className="text-button" type="button" onClick={() => setCommentsOpen(false)}>Hide</button></div>
      <div className="post-comments__body">
        {commentsQuery.isLoading && <LoadingTile rows={3} />}
        {commentsQuery.data?.length === 0 && <EmptyState title="Start a kind conversation" body="Thoughtful comments make the community feel like home." />}
        {commentsQuery.data?.map(({ comment: item, profile }) => <div className="comment" key={item.id}>
          <Avatar src={profile.avatarUrl} label={profile.displayName} size="sm" />
          <div><strong>{profile.displayName}</strong><span>@{profile.handle} · {formatTime(item.createdAt)}</span><p>{item.body}</p></div>
        </div>)}
      </div>
      <form className="comment-form" onSubmit={submitComment}>
        <input value={comment} onChange={event => setComment(event.target.value)} placeholder={isAuthenticated ? "Add something thoughtful…" : "Sign in to leave a comment"} disabled={addComment.isPending} maxLength={1000} />
        <button type="submit" className="send-button" aria-label="Submit comment" disabled={addComment.isPending}><ArrowUpRight size={19} /></button>
      </form>
      </div>
    </article>
    {editOpen && createPortal(<div className="modal-layer modal-layer--nested" role="dialog" aria-modal="true" aria-labelledby={`edit-post-title-${post.id}`}><form className="confirm-card" onSubmit={event => { event.preventDefault(); updatePost.mutate({ postId: post.id, caption: editCaption }); }}><span className="eyebrow">Post action</span><h2 id={`edit-post-title-${post.id}`}>Edit your post</h2><label className="field-label">Caption<textarea value={editCaption} onChange={event => setEditCaption(event.target.value)} maxLength={2000} autoFocus /></label><div className="editor-footer"><button type="button" className="text-button" onClick={() => setEditOpen(false)}>Cancel</button><button type="submit" className="primary-button" disabled={updatePost.isPending}>{updatePost.isPending ? "Saving…" : "Save changes"}<Check size={17} /></button></div></form></div>, document.body)}
    {deleteOpen && createPortal(<div className="modal-layer modal-layer--nested" role="alertdialog" aria-modal="true" aria-labelledby={`delete-post-title-${post.id}`}><div className="confirm-card"><span className="eyebrow">Post action</span><h2 id={`delete-post-title-${post.id}`}>Delete this post?</h2><p>This permanently removes the post and its comments, likes, and hashtag links.</p><div className="editor-footer"><button type="button" className="text-button" onClick={() => setDeleteOpen(false)}>Keep post</button><button type="button" className="danger-button danger-button--solid" onClick={() => deletePost.mutate({ postId: post.id })} disabled={deletePost.isPending}>{deletePost.isPending ? "Deleting…" : "Delete post"}</button></div></div></div>, document.body)}
    </>
  );
}

function Composer({ isAuthenticated, onLogin }: { isAuthenticated: boolean; onLogin: () => void }) {
  const [postType, setPostType] = useState<"text" | "image" | "video">("text");
  const [inlineText, setInlineText] = useState("");
  const [fileData, setFileData] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();
  const upload = trpc.media.uploadPostMedia.useMutation({ onError: error => toast.error(error.message) });
  const create = trpc.social.createPost.useMutation({
    onSuccess: () => {
      setPostType("text");
      setInlineText("");
      setFileData(null);
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      utils.social.mine.invalidate();
      utils.social.profile.invalidate();
      toast.success("Your post is now part of Furrio.");
    },
    onError: error => toast.error(error.message),
  });
  const startMedia = (type: "image" | "video") => {
    if (!isAuthenticated) return onLogin();
    setPostType(type);
    setFileData(null);
    (type === "image" ? imageInputRef : videoInputRef).current?.click();
  };
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const maxBytes = postType === "video" ? 25 * 1024 * 1024 : 4 * 1024 * 1024;
    if (file.size > maxBytes) return toast.error(postType === "video" ? "Choose a video smaller than 25 MB." : "Choose an image smaller than 4 MB.");
    const reader = new FileReader();
    reader.onload = () => setFileData(String(reader.result || ""));
    reader.readAsDataURL(file);
  };
  const publish = async () => {
    if (!isAuthenticated) return onLogin();
    const caption = inlineText.trim();
    if (postType === "text") {
      if (!caption) return toast.error("Write something before publishing.");
      return create.mutate({ mediaType: "text", imageUrl: null, imageKey: null, caption });
    }
    if (!fileData) return toast.error(postType === "video" ? "Choose a video first." : "Choose an image first.");
    try {
      const uploaded = await upload.mutateAsync({ dataUrl: fileData, mediaType: postType });
      await create.mutateAsync({ mediaType: postType, imageUrl: uploaded.url, imageKey: uploaded.key, caption });
    } catch {
      // The mutation shows a user-facing error toast.
    }
  };
  return <div className="compose-cta" role="region" aria-label="Create a Furrio post">
    <span className="compose-cta__avatar" aria-hidden="true">{postType === "video" ? <Video size={18} /> : postType === "image" ? <ImagePlus size={18} /> : <Feather size={18} />}</span>
    <input className="compose-cta__input" type="text" value={inlineText} placeholder={fileData ? `Add a caption for your ${postType}…` : "Share something…"} onChange={event => setInlineText(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); void publish(); } }} aria-label="Write a post or caption" />
    <div className="compose-cta__tools" aria-label="Post tools">
      <button type="button" className="compose-tool compose-tool--post" onClick={() => void publish()} aria-label="Publish post" title="Post" disabled={upload.isPending || create.isPending}><Send size={16} /><span>{upload.isPending || create.isPending ? "…" : "Post"}</span></button>
      <button type="button" className="compose-tool" onClick={() => startMedia("image")} aria-label="Add an image" title="Add image" disabled={upload.isPending || create.isPending}><ImagePlus size={17} /></button>
      <button type="button" className="compose-tool" onClick={() => startMedia("video")} aria-label="Add a video" title="Add video" disabled={upload.isPending || create.isPending}><Video size={17} /></button>
    </div>
    <input ref={imageInputRef} className="visually-hidden-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} />
    <input ref={videoInputRef} className="visually-hidden-file" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleFile} />
  </div>;
}

function EditProfile({ profile, onClose }: { profile: CreatorProfile; onClose: () => void }) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [handle, setHandle] = useState(profile.handle);
  const [fursonaName, setFursonaName] = useState(profile.fursonaName || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [creator, setCreator] = useState(profile.isCreator);
  const [avatarData, setAvatarData] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(profile.avatarUrl || null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const { logout } = useAuth0();
  const utils = trpc.useUtils();
  const upload = trpc.media.uploadImage.useMutation({ onError: error => toast.error(error.message) });
  const save = trpc.social.updateProfile.useMutation({
    onSuccess: () => {
      utils.social.mine.invalidate();
      utils.social.home.invalidate();
      utils.social.explore.invalidate();
      onClose();
      toast.success("Your public identity has been refreshed.");
    },
    onError: error => toast.error(error.message),
  });
  const deleteAccount = trpc.auth.deleteAccount.useMutation({ onError: error => toast.error(error.message) });
  const onAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return toast.error("Choose an image smaller than 4 MB.");
    const reader = new FileReader();
    reader.onload = () => { const data = String(reader.result || ""); setAvatarData(data); setAvatarPreview(data); };
    reader.readAsDataURL(file);
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const uploaded = avatarData ? await upload.mutateAsync({ dataUrl: avatarData, purpose: "avatar" }) : undefined;
      await save.mutateAsync({
        displayName,
        handle,
        fursonaName: fursonaName.trim() || null,
        bio: bio.trim() || null,
        isCreator: creator,
        avatarUrl: uploaded?.url ?? profile.avatarUrl ?? null,
        avatarKey: uploaded?.key ?? profile.avatarKey ?? null,
      });
    } catch {
      // The mutation shows a user-facing error toast.
    }
  };
  const confirmDelete = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await deleteAccount.mutateAsync({ confirmation: deleteConfirmation });
      utils.auth.me.setData(undefined, null);
      toast.success("Your Furrio account has been deleted.");
      await logout({ logoutParams: { returnTo: getAuth0RedirectOrigin() } });
    } catch {
      // The mutation shows a user-facing error toast.
    }
  };
  return <div className="modal-layer" role="dialog" aria-modal="true" aria-label="Edit account profile"><form className="profile-editor" onSubmit={submit}>
    <div className="drawer-heading"><div><span className="eyebrow">Account profile editor</span><h2>Customize your Furrio identity</h2></div><button className="icon-button" type="button" onClick={onClose} aria-label="Close profile editor"><X size={20} /></button></div>
    <div className="editor-avatar"><Avatar src={avatarPreview} label={displayName || "Furrio member"} size="xl" /><label className="secondary-button">Change photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={onAvatar} /></label></div>
    <div className="two-fields"><label className="field-label">Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} minLength={1} maxLength={80} required /></label><label className="field-label">Handle<div className="input-with-icon"><AtSign size={16} /><input value={handle} onChange={event => setHandle(event.target.value.toLowerCase())} pattern="[a-z0-9_]{3,32}" minLength={3} maxLength={32} required /></div></label></div>
    <label className="field-label">Fursona name<input value={fursonaName} onChange={event => setFursonaName(event.target.value)} maxLength={80} placeholder="How does your fursona answer the call?" /></label>
    <label className="field-label">Bio<textarea value={bio} onChange={event => setBio(event.target.value)} maxLength={500} placeholder="A few words about your world…" /></label>
    <label className="creator-toggle"><input type="checkbox" checked={creator} onChange={event => setCreator(event.target.checked)} /><span><strong>Creator profile</strong><small>Present your work and build your audience on Furrio.</small></span></label>
    <div className="editor-footer"><button type="button" className="text-button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={save.isPending || upload.isPending}>{save.isPending || upload.isPending ? "Saving…" : "Save profile"}<Check size={17} /></button></div>
    <div className="danger-zone"><div><strong>Delete account</strong><p>Permanently remove your profile, posts, likes, comments, follows, and linked sign-in identities.</p></div><button type="button" className="danger-button" onClick={() => setDeleteOpen(true)}>Delete account</button></div>
  </form>{deleteOpen && <div className="modal-layer modal-layer--nested" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" aria-describedby="delete-account-description"><form className="confirm-card" onSubmit={confirmDelete}><span className="eyebrow">Permanent action</span><h2 id="delete-account-title">Delete your Furrio account?</h2><p id="delete-account-description">This cannot be undone. Your profile and all of your Furrio content will be permanently removed.</p><label className="field-label">Type DELETE to confirm<input autoFocus value={deleteConfirmation} onChange={event => setDeleteConfirmation(event.target.value)} autoComplete="off" spellCheck={false} /></label><div className="editor-footer"><button type="button" className="text-button" onClick={() => { setDeleteOpen(false); setDeleteConfirmation(""); }}>Keep account</button><button className="danger-button danger-button--solid" type="submit" disabled={deleteConfirmation !== "DELETE" || deleteAccount.isPending}>{deleteAccount.isPending ? "Deleting…" : "Delete permanently"}</button></div></form></div>}</div>;
}

function Sidebar({ active, onSelect }: { active: Section; onSelect: (section: Section) => void }) {
  const items: { name: Section; icon: typeof HomeIcon }[] = [{ name: "Home", icon: HomeIcon }, { name: "Explore", icon: Compass }, { name: "Profile", icon: UserRound }];
  return <aside className="sidebar"><button className="wordmark" onClick={() => onSelect("Home")}><span><PawPrint size={22} /></span>Furrio</button><nav className="side-nav" aria-label="Primary navigation">{items.map(item => { const Icon = item.icon; return <button key={item.name} className={active === item.name ? "side-nav__item side-nav__item--active" : "side-nav__item"} onClick={() => onSelect(item.name)}><Icon size={19} />{item.name}</button>; })}</nav><div className="sidebar__bottom"><div className="sidebar-note"><Sparkles size={17} /><span><strong>Kindness is the culture.</strong><small>Share with care, celebrate freely.</small></span></div><button className="side-nav__item" onClick={() => toast.message("Community guidelines will be available before launch.")}><Settings2 size={18} />Community guide</button></div></aside>;
}

function RightRail({ creators, tags, isAuthenticated, onLogin, onProfile, onTag, onExplore }: { creators: CreatorCard[]; tags: { name: string; postCount: number }[]; isAuthenticated: boolean; onLogin: () => void; onProfile: (handle: string) => void; onTag: (tag: string) => void; onExplore: () => void }) {
  return <aside className="right-rail"><section className="rail-card"><div className="rail-heading"><div><span className="eyebrow">Discover</span><h3>Creativity, in motion</h3></div><Compass size={18} /></div><p>Find visual stories, maker-led worlds, and kindred spirits from across the community.</p><button className="rail-link" onClick={onExplore}>Browse the community <ArrowUpRight size={15} /></button></section>
    <section className="rail-section"><div className="section-header"><h3>Creators to know</h3><button onClick={() => toast.message("Explore will surface more creators as the community grows.")}>See all</button></div>{creators.length ? creators.slice(0, 4).map(creator => <div className="creator-row" key={creator.userId}><button className="identity-button" onClick={() => onProfile(creator.handle)}><Avatar src={creator.avatarUrl} label={creator.displayName} size="sm" /><span><strong>{creator.displayName}</strong><small>@{creator.handle}</small></span></button><FollowButton creator={creator} isAuthenticated={isAuthenticated} onLogin={onLogin} /></div>) : <p className="rail-empty">Creator recommendations will appear as members share their work.</p>}</section>
    <section className="rail-section"><div className="section-header"><h3>On the trail</h3></div>{tags.length ? <div className="trail-tags">{tags.slice(0, 6).map(tag => <button key={tag.name} onClick={() => onTag(tag.name)}><span>#{tag.name}</span><small>{formatCount(Number(tag.postCount))} posts</small></button>)}</div> : <p className="rail-empty">Trending tags will gather here once the first posts arrive.</p>}</section>
  </aside>;
}

function HomeView({ isAuthenticated, onLogin, onTag, onProfile }: { isAuthenticated: boolean; onLogin: () => void; onTag: (tag: string) => void; onProfile: (handle: string) => void }) {
  const home = trpc.social.home.useQuery();
  const posts = (home.data?.posts || []) as FurrioPost[];
  return <><header className="page-heading"><div><span className="eyebrow">Your circle</span><h1>Home</h1><p>Fresh thoughts and creations from the community.</p></div><button className="heading-icon" onClick={() => toast.message("Your feed refreshes whenever new posts arrive.")} aria-label="Feed information"><Sparkles size={18} /></button></header><Composer isAuthenticated={isAuthenticated} onLogin={onLogin} /><div className="feed-stack">{home.isLoading && <><LoadingTile rows={5} /><LoadingTile rows={4} /></>}{!home.isLoading && posts.length === 0 && <EmptyState title="The feed is waiting for its first spark" body="Share a thought, start a conversation, and set the tone for the Furrio community." action={<button className="primary-button" onClick={onLogin}>Enter Furrio <ArrowUpRight size={17} /></button>} />}{posts.map(post => <PostCard key={post.id} post={post} isAuthenticated={isAuthenticated} onLogin={onLogin} onTag={onTag} onProfile={onProfile} />)}</div></>;
}

function ExploreView({ isAuthenticated, onLogin, onTag, onProfile, selectedTag, onClearTag }: { isAuthenticated: boolean; onLogin: () => void; onTag: (tag: string) => void; onProfile: (handle: string) => void; selectedTag: string | null; onClearTag: () => void }) {
  const explore = trpc.social.explore.useQuery(undefined, { enabled: !selectedTag });
  const tagQuery = trpc.social.hashtag.useQuery({ name: selectedTag || "furrio" }, { enabled: Boolean(selectedTag) });
  const posts = (selectedTag ? tagQuery.data?.posts : explore.data?.posts || []) as FurrioPost[];
  const creators = (explore.data?.creators || []) as CreatorCard[];
  const tags = explore.data?.tags || [];
  const loading = selectedTag ? tagQuery.isLoading : explore.isLoading;
  return <><header className="page-heading page-heading--explore"><div><span className="eyebrow">Beyond your circle</span><h1>{selectedTag ? `#${selectedTag}` : "Explore"}</h1><p>{selectedTag ? "A visual trail shaped by this shared tag." : "Follow the ideas, people, and visual worlds gaining momentum."}</p></div>{selectedTag ? <button className="secondary-button" onClick={onClearTag}><ArrowLeft size={16} />All discovery</button> : <button className="heading-icon" onClick={() => toast.message("Discovery grows naturally from public community activity.")} aria-label="Explore information"><Search size={18} /></button>}</header>
    {!selectedTag && <section className="tag-spotlight"><div><span className="eyebrow">Popular pathways</span><h2>Find a shared thread</h2></div><div className="tag-spotlight__list">{tags.length ? tags.slice(0, 6).map(tag => <button key={tag.name} onClick={() => onTag(tag.name)}><span>#{tag.name}</span><small>{formatCount(Number(tag.postCount))} creations</small></button>) : <span className="empty-inline">The community’s most-used tags will gather here.</span>}</div></section>}
    {!selectedTag && <section className="creator-discovery"><div className="section-header"><div><span className="eyebrow">Makers & muses</span><h2>Meet the community</h2></div></div>{creators.length ? <div className="creator-grid">{creators.map(creator => <article className="creator-card" key={creator.userId}><button className="creator-card__identity" onClick={() => onProfile(creator.handle)}><Avatar src={creator.avatarUrl} label={creator.displayName} size="lg" /><div><h3>{creator.displayName}</h3><p>@{creator.handle}</p></div></button><p className="creator-card__bio">{creator.bio || "A new voice in the Furrio community."}</p><div className="creator-card__meta"><span>{formatCount(creator.postCount)} posts</span><span>{formatCount(creator.followerCount)} followers</span></div><FollowButton creator={creator} isAuthenticated={isAuthenticated} onLogin={onLogin} /></article>)}</div> : <EmptyState title="A fresh canvas for discovery" body="Creator profiles will appear here as members begin sharing their worlds." />}</section>}
    <section className="explore-feed"><div className="section-header"><div><span className="eyebrow">{selectedTag ? "Tag feed" : "Popular now"}</span><h2>{selectedTag ? `Posts tagged #${selectedTag}` : "Community highlights"}</h2></div></div><div className="feed-stack">{loading && <LoadingTile rows={5} />}{!loading && posts.length === 0 && <EmptyState title="No creations on this trail yet" body={selectedTag ? "Be the first to share something using this tag." : "Popular community posts will appear here as members begin posting."} />}{posts.map(post => <PostCard key={post.id} post={post} isAuthenticated={isAuthenticated} onLogin={onLogin} onTag={onTag} onProfile={onProfile} />)}</div></section></>;
  }

function AuthChoiceGroup({ onLogin, onJoin, compact = false }: { onLogin: () => void; onJoin: () => void; compact?: boolean }) {
  return <div className={compact ? "auth-choice-group auth-choice-group--compact" : "auth-choice-group"} aria-label="Furrio account actions"><button className="secondary-button" onClick={onLogin}>Log in <ArrowUpRight size={16} /></button><button className="primary-button" onClick={onJoin}>Create profile <ArrowUpRight size={16} /></button></div>;
}

function ProfileView({ isAuthenticated, onLogin, onJoin, handle, onBack, onTag, onProfile }: { isAuthenticated: boolean; onLogin: () => void; onJoin: () => void; handle: string | null; onBack: () => void; onTag: (tag: string) => void; onProfile: (handle: string) => void }) {
  const [editing, setEditing] = useState(false);
  // Keep the signed-in profile loaded even while visiting a public handle so
  // ownership is based on the account identity, not the current URL-like view.
  const mine = trpc.social.mine.useQuery(undefined, { enabled: isAuthenticated });
  const publicProfile = trpc.social.profile.useQuery({ handle: handle || "furrio" }, { enabled: Boolean(handle) });
  if (!isAuthenticated && !handle) return <div className="auth-empty"><span className="empty-state__mark"><PawPrint size={22} /></span><span className="eyebrow">Your corner of Furrio</span><h1>Make a profile that feels like you.</h1><p>Share your fursona, your creations, and the people whose worlds you want to follow.</p><AuthChoiceGroup onLogin={onLogin} onJoin={onJoin} /></div>;
  const profileData = handle ? publicProfile.data : mine.data;
  const profile = profileData?.profile as CreatorProfile | undefined;
  const posts = (profileData?.posts || []) as FurrioPost[];
  const profileQuery = handle ? publicProfile : mine;
  const owner = isAuthenticated && profile?.userId === (mine.data?.profile as CreatorProfile | undefined)?.userId;
  const followerCount = Number(profileData?.followerCount || 0);
  const followingCount = Number(profileData?.followingCount || 0);
  const publicCreator: CreatorCard | undefined = profile ? { ...profile, followerCount, followingCount, postCount: posts.length, followedByViewer: Boolean((profileData as { followedByViewer?: boolean } | undefined)?.followedByViewer) } as CreatorCard : undefined;
  if (profileQuery.isLoading) return <><header className="page-heading"><div><span className="eyebrow">Public identity</span><h1>Profile</h1></div></header><LoadingTile rows={6} /></>;
  if (profileQuery.isError) return <div className="auth-empty"><span className="empty-state__mark"><PawPrint size={22} /></span><span className="eyebrow">Profile unavailable</span><h1>We couldn’t load this corner of Furrio.</h1><p>{profileQuery.error.message || "Please try again in a moment."}</p><button className="primary-button" onClick={() => profileQuery.refetch()}>Try again <ArrowUpRight size={17} /></button></div>;
  if (!profile) return <div className="auth-empty"><span className="empty-state__mark"><PawPrint size={22} /></span><span className="eyebrow">Profile unavailable</span><h1>This profile is not ready yet.</h1><p>Try refreshing the profile or return to Home.</p><button className="primary-button" onClick={() => profileQuery.refetch()}>Refresh profile <ArrowUpRight size={17} /></button></div>;
  return <><header className="page-heading">{handle ? <button className="back-link" onClick={onBack}><ArrowLeft size={17} />Back to your profile</button> : <div><span className="eyebrow">Account profile</span><h1>Your profile</h1><p>Shape the identity and creative presence you share with Furrio.</p></div>}</header><section className="profile-hero"><div className="profile-hero__ambient" /><div className="profile-hero__top"><Avatar src={profile.avatarUrl} label={profile.displayName} size="xl" /><div className="profile-hero__actions">{owner ? <button className="secondary-button" onClick={() => setEditing(true)}><Settings2 size={16} />Edit account profile</button> : publicCreator && <FollowButton creator={publicCreator} isAuthenticated={isAuthenticated} onLogin={onLogin} />}</div></div><div className="profile-hero__identity"><span className="eyebrow">{profile.isCreator ? "Creator profile" : "Furrio member"}</span><h2>{profile.displayName}</h2><p className="profile-handle">@{profile.handle}{profile.fursonaName && <><i>·</i>{profile.fursonaName}</>}</p><p className="profile-bio">{profile.bio || "This member is shaping their corner of Furrio."}</p></div><div className="profile-stats"><span><strong>{formatCount(posts.length)}</strong> creations</span><span><strong>{formatCount(followerCount)}</strong> followers</span><span><strong>{formatCount(followingCount)}</strong> following</span></div></section><section className="profile-posts"><div className="section-header"><div><span className="eyebrow">Post archive</span><h2>{owner ? "Your posts" : `${profile.displayName}'s posts`}</h2></div>{owner && <span className="post-count">{posts.length} published</span>}</div>{posts.length ? <div className="post-grid">{posts.map(post => <article className="post-grid__item" key={post.id}>{post.mediaType === "image" && post.imageUrl ? <img src={post.imageUrl} alt={post.caption || `Artwork by ${profile.displayName}`} /> : post.mediaType === "video" && post.imageUrl ? <video src={post.imageUrl} muted playsInline preload="metadata" aria-label={post.caption || `Video by ${profile.displayName}`} /> : <div className="post-grid__text"><Feather size={20} /><span>{post.caption}</span></div>}<div><Heart size={15} fill="currentColor" />{formatCount(post.likeCount)}<MessageCircle size={15} />{formatCount(post.commentCount)}</div></article>)}</div> : <EmptyState title={owner ? "Your archive is ready" : "No public creations yet"} body={owner ? "Your posts will form a rich archive here." : "When this member shares a post, it will appear in their public archive."} />}</section>{editing && <EditProfile profile={profile} onClose={() => setEditing(false)} />}</>;
}

export default function FurrioApp() {
  const { user, isLoading: authLoading, isAuthenticated, logout, loginWithRedirect } = useAuth0();
  const authRedirectInFlight = useRef(false);
  const [active, setActive] = useState<Section>("Home");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const home = trpc.social.home.useQuery();
  const explore = trpc.social.explore.useQuery();
  const creators = ((active === "Home" ? home.data?.creators : explore.data?.creators) || []) as CreatorCard[];
  const tags = explore.data?.tags || [];
  const chooseSection = (section: Section) => { setActive(section); if (section !== "Explore") setSelectedTag(null); setSelectedProfile(null); };
  const viewTag = (tag: string) => { setSelectedTag(tag); setSelectedProfile(null); setActive("Explore"); };
  const viewProfile = (handle: string) => { setSelectedProfile(handle); setSelectedTag(null); setActive("Profile"); };
  if (authLoading) return <div className="app-loading"><PawPrint size={26} /><span>Entering Furrio</span></div>;
  const startAuth0 = (screenHint: "login" | "signup") => {
    if (authRedirectInFlight.current || isAuthenticated) return;
    authRedirectInFlight.current = true;
    void loginWithRedirect({ authorizationParams: { screen_hint: screenHint } }).catch(() => {
      authRedirectInFlight.current = false;
    });
  };
  const startLogin = () => startAuth0("login");
  const startJoin = () => startAuth0("signup");
  const displayName = user?.name || user?.email || "Furrio member";
  const activeNavClass = `mobile-nav--${active.toLowerCase()}`;
  return <div className="furrio-app"><Sidebar active={active} onSelect={chooseSection} /><main className="main-column"><header className="mobile-header"><button className="wordmark" onClick={() => chooseSection("Home")}><span><PawPrint size={20} /></span>Furrio</button><button className="icon-button" onClick={() => chooseSection("Profile")} aria-label="Open profile"><Avatar label={displayName} size="sm" /></button></header>{active === "Home" && <HomeView isAuthenticated={isAuthenticated} onLogin={startLogin} onTag={viewTag} onProfile={viewProfile} />}{active === "Explore" && <ExploreView isAuthenticated={isAuthenticated} onLogin={startLogin} onTag={viewTag} onProfile={viewProfile} selectedTag={selectedTag} onClearTag={() => setSelectedTag(null)} />}<div className={active === "Profile" ? "section-view" : "section-view section-view--hidden"}><ProfileView isAuthenticated={isAuthenticated} onLogin={startLogin} onJoin={startJoin} handle={selectedProfile} onBack={() => setSelectedProfile(null)} onTag={viewTag} onProfile={viewProfile} /></div></main><RightRail creators={creators} tags={tags} isAuthenticated={isAuthenticated} onLogin={startLogin} onProfile={viewProfile} onTag={viewTag} onExplore={() => chooseSection("Explore")} /><div className="account-dock">{isAuthenticated ? <><Avatar label={displayName} size="sm" /><div><strong>{displayName}</strong><small>Signed in</small></div><button className="icon-button" onClick={() => logout({ logoutParams: { returnTo: getAuth0RedirectOrigin() } })} aria-label="Sign out"><LogOut size={17} /></button></> : <AuthChoiceGroup onLogin={startLogin} onJoin={startJoin} compact />}</div><nav className={`mobile-nav ${activeNavClass}`} aria-label="Mobile navigation"><span className="mobile-nav__glider" aria-hidden="true" />{([{ name: "Home", icon: HomeIcon }, { name: "Explore", icon: Compass }, { name: "Profile", icon: UserRound }] as const).map(item => { const Icon = item.icon; return <button key={item.name} className={active === item.name ? "mobile-nav__item mobile-nav__item--active" : "mobile-nav__item"} onClick={() => chooseSection(item.name)}><span className="mobile-nav__icon"><Icon size={19} /></span><span>{item.name}</span></button>; })}</nav></div>;
}
