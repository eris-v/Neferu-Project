import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  deletePost,
  getCommunityPosts,
  getHomeFeed,
  updatePost,
  voteOnPost,
} from "../services/api";
import { formatTime } from "../utils/formatTime";
import UserAvatar, { resolveAvatarUrl } from "../components/UserAvatar";

export function PostCard({
  post,
  isLoggedIn,
  isAuthor,
  isMod,
  onUpdated,
  onDeleted,
}) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content || "");
  const [editImage, setEditImage] = useState(post.image || "");
  const [editImageFile, setEditImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");

  const communityName =
    typeof post.community === "object" ? post.community?.name : post.community;
  const authorName =
    typeof post.author === "object" ? post.author?.username : post.author;
  const authorAvatar =
    typeof post.author === "object" ? post.author?.avatar : "";

  const handleVote = async (value) => {
    if (!isLoggedIn || voting) return;
    setVoting(true);
    setError("");
    try {
      const res = await voteOnPost(post.id, value);
      onUpdated?.({
        ...post,
        upvotes: res.data.upvotes,
        downvotes: res.data.downvotes,
        score: res.data.score,
        userVote: res.data.userVote,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setVoting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await updatePost(post.id, {
        title: editTitle,
        content: editContent,
        image: editImage,
        imageFile: editImageFile,
      });
      onUpdated?.(res.data.post);
      setEditImageFile(null);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const label =
      isMod && !isAuthor
        ? "remove this post as moderator"
        : "delete this post";
    if (!window.confirm(`Are you sure you want to ${label}?`)) return;
    setError("");
    try {
      await deletePost(post.id);
      onDeleted?.(post.id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <article className="neferu-card rounded-xl p-5 hover:border-border-strong transition">

      <div className="flex items-center justify-between text-xs text-muted mb-2.5 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          {communityName && (
            <>
              <Link
                to={`/r/${communityName}`}
                className="px-2.5 py-0.5 rounded-full bg-gold-soft border border-gold/30 font-semibold text-gold-deep hover:border-gold transition"
              >
                r/{communityName}
              </Link>
              <span className="text-border-strong">·</span>
            </>
          )}
          <span className="inline-flex items-center gap-1.5">
            {authorName ? (
              <Link
                to={`/u/${authorName}`}
                className="inline-flex items-center gap-1.5 text-ink hover:text-lapis hover:underline font-medium"
              >
                <UserAvatar
                  src={authorAvatar}
                  username={authorName}
                  size="xs"
                />
                <span>u/{authorName}</span>
              </Link>
            ) : (
              "u/unknown"
            )}
          </span>
          <span className="text-border-strong">·</span>
          <span>{formatTime(post.createdAt)}</span>
        </div>

        {isLoggedIn && (isAuthor || isMod) && (
          <div className="flex gap-3 shrink-0">
            {isAuthor && (
              <button
                type="button"
                onClick={() => {
                  setEditing((v) => !v);
                  setError("");
                }}
                className="text-stone hover:text-lapis cursor-pointer"
              >
                {editing ? "Cancel" : "Edit"}
              </button>
            )}
            <button
              type="button"
              onClick={handleDelete}
              className="text-red-600 hover:underline cursor-pointer"
            >
              {isMod && !isAuthor ? "Remove" : "Delete"}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="space-y-2.5 mb-3">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            required
            maxLength={200}
            className="w-full px-3 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
          />
          <textarea
            rows="3"
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            placeholder="Post text (optional)"
            className="w-full px-3 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
          />
          <input
            type="text"
            value={editImage}
            onChange={(e) => {
              setEditImage(e.target.value);
              setEditImageFile(null);
            }}
            placeholder="Image URL (optional)"
            className="w-full px-3 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
          />
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={(e) => setEditImageFile(e.target.files?.[0] || null)}
            className="block text-xs text-muted file:mr-3 file:py-1 file:px-3 file:rounded-full file:border file:border-border file:bg-cream file:text-ink file:cursor-pointer"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-3.5 py-1 rounded-full border border-border text-xs text-stone hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      ) : (
        <>
          <Link to={`/post/${post.id}`} className="block group">
            <h2 className="font-display text-lg font-semibold text-ink mb-1.5 group-hover:text-lapis transition">
              {post.title}
            </h2>
          </Link>
          {post.content && (
            <p className="text-sm text-stone leading-relaxed mb-3 line-clamp-3 whitespace-pre-line">
              {post.content}
            </p>
          )}
          {post.image && (
            <img
              src={resolveAvatarUrl(post.image)}
              alt={post.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-96 object-cover rounded-lg border border-border mb-3"
            />
          )}
        </>
      )}

      <div className="flex items-center gap-2.5 pt-1">
        {isLoggedIn ? (
          <>
            <div className="flex items-center bg-papyrus border border-border rounded-full px-2.5 py-1 gap-2 text-sm">
              <button
                type="button"
                disabled={voting}
                onClick={() => handleVote(1)}
                className={`cursor-pointer transition ${
                  post.userVote === 1
                    ? "text-lapis font-bold"
                    : "text-muted hover:text-lapis"
                }`}
                aria-label="Upvote"
                title="Upvote"
              >
                ▲
              </button>
              <span className="font-semibold text-ink min-w-[1.25rem] text-center text-xs">
                {post.score ?? 0}
              </span>
              <button
                type="button"
                disabled={voting}
                onClick={() => handleVote(-1)}
                className={`cursor-pointer transition ${
                  post.userVote === -1
                    ? "text-terracotta font-bold"
                    : "text-muted hover:text-terracotta"
                }`}
                aria-label="Downvote"
                title="Downvote"
              >
                ▼
              </button>
            </div>

            <Link
              to={`/post/${post.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-papyrus border border-border hover:border-border-strong hover:bg-cream text-xs text-stone hover:text-ink transition"
            >
              <span>
                {post.commentCount ?? 0}{" "}
                {post.commentCount === 1 ? "Comment" : "Comments"}
              </span>
            </Link>
          </>
        ) : (
          <span className="text-xs text-muted italic">
            Sign in to vote or view comments.
          </span>
        )}
      </div>
    </article>
  );
}

export default function HomeFeedPage({ communityId = null }) {
  const { user, isLoggedIn } = useAuth();

  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setPage(1);

    const fetcher = communityId
      ? getCommunityPosts(communityId, { page: 1, limit: 10, sort })
      : getHomeFeed({ page: 1, limit: 10, sort });

    fetcher
      .then((res) => {
        if (cancelled) return;
        setPosts(res.data.posts || []);
        setHasMore(Boolean(res.data.pagination?.hasMore));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [communityId, sort, isLoggedIn]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    setError("");
    try {
      const res = communityId
        ? await getCommunityPosts(communityId, {
            page: nextPage,
            limit: 10,
            sort,
          })
        : await getHomeFeed({ page: nextPage, limit: 10, sort });

      setPosts((prev) => [...prev, ...(res.data.posts || [])]);
      setPage(nextPage);
      setHasMore(Boolean(res.data.pagination?.hasMore));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleUpdated = (updatedPost) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === updatedPost.id ? updatedPost : p))
    );
  };

  const handleDeleted = (deletedId) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedId));
  };

  return (
    <div className="space-y-4">

      {!communityId && (
        <div className="neferu-card rounded-xl overflow-hidden">
          <div className="h-1 w-full neferu-frieze" />
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <span className="font-display text-[11px] uppercase tracking-[0.22em] text-gold-deep">
                Neferu Community
              </span>
              <h1 className="font-display text-xl font-bold text-ink mt-0.5">
                Discussions &amp; Stories
              </h1>
              <p className="text-xs text-muted mt-0.5">
                Explore communities, share ideas, and connect in real time.
              </p>
            </div>
            <img
              src="/neferu-mark.png"
              alt="Neferu lotus"
              className="hidden sm:block h-12 w-auto object-contain opacity-95 shrink-0"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between pb-2.5 border-b border-border">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSort("new")}
            className={`px-4 py-1.5 rounded-full text-sm font-medium cursor-pointer transition ${
              sort === "new"
                ? "bg-lapis-soft text-lapis"
                : "text-stone hover:bg-cream hover:text-ink"
            }`}
          >
            New
          </button>
          <button
            type="button"
            onClick={() => setSort("top")}
            className={`px-4 py-1.5 rounded-full text-sm font-medium cursor-pointer transition ${
              sort === "top"
                ? "bg-lapis-soft text-lapis"
                : "text-stone hover:bg-cream hover:text-ink"
            }`}
          >
            Top
          </button>
        </div>

        <span className="hidden sm:inline text-xs text-muted">
          {sort === "new" ? "Newest first" : "Highest voted"}
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-muted">
          Loading posts...
        </div>
      ) : posts.length === 0 ? (
        <div className="p-8 text-center rounded-xl neferu-card text-sm text-muted space-y-2">
          <p className="font-display text-ink font-medium">No posts yet.</p>
          {isLoggedIn && (
            <p className="text-xs">
              Join a community and{" "}
              <Link to="/submit" className="text-lapis hover:underline">
                create the first post
              </Link>
              .
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {posts.map((post) => {
            const authorId =
              typeof post.author === "object" ? post.author?.id : post.author;
            const communityCreator =
              typeof post.community === "object"
                ? post.community?.creator
                : null;
            return (
              <PostCard
                key={post.id}
                post={post}
                isLoggedIn={isLoggedIn}
                isAuthor={Boolean(user && String(user.id) === String(authorId))}
                isMod={Boolean(
                  user &&
                    communityCreator &&
                    String(user.id) === String(communityCreator)
                )}
                onUpdated={handleUpdated}
                onDeleted={handleDeleted}
              />
            );
          })}
        </div>
      )}

      {hasMore && (
        <div className="pt-3 text-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="px-6 py-2 rounded-full border border-border-strong bg-surface hover:border-lapis hover:text-lapis text-stone text-sm font-medium disabled:opacity-50 cursor-pointer transition"
          >
            {loadingMore ? "Loading..." : "Load More"}
          </button>
        </div>
      )}
    </div>
  );
}
