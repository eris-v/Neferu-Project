import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  deletePost,
  getPostById,
  getPostComments,
  moderateDeletePost,
  summarizePost,
  updatePost,
  voteOnPost,
} from "../services/api";
import { formatTime } from "../utils/formatTime";
import UserAvatar, { resolveAvatarUrl } from "../components/UserAvatar";
import CommentSection from "../components/CommentSection";

export default function PostDetailPage() {
  const { postId } = useParams();
  const { user, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);

  const [aiSummary, setAiSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editImage, setEditImage] = useState("");
  const [editImageFile, setEditImageFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadComments = useCallback(async () => {
    if (!isLoggedIn) {
      setComments([]);
      return;
    }
    const res = await getPostComments(postId);
    setComments(res.data.comments || []);
    setPost((prev) =>
      prev ? { ...prev, commentCount: res.data.totalComments } : prev
    );
  }, [postId, isLoggedIn]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setAiSummary("");

    const tasks = [getPostById(postId)];
    if (isLoggedIn) tasks.push(getPostComments(postId));

    Promise.all(tasks)
      .then(([postRes, commentsRes]) => {
        if (cancelled) return;
        const loaded = postRes.data.post;
        setPost(loaded);
        setEditTitle(loaded.title);
        setEditContent(loaded.content || "");
        setEditImage(loaded.image || "");
        if (commentsRes) {
          setComments(commentsRes.data.comments || []);
        } else {
          setComments([]);
        }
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
  }, [postId, isLoggedIn]);

  const handleVote = async (value) => {
    if (!isLoggedIn || voting || !post) return;
    setVoting(true);
    setError("");
    try {
      const res = await voteOnPost(post.id, value);
      setPost((prev) => ({
        ...prev,
        upvotes: res.data.upvotes,
        downvotes: res.data.downvotes,
        score: res.data.score,
        userVote: res.data.userVote,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setVoting(false);
    }
  };

  const handleSummarize = async () => {
    if (!isLoggedIn || summarizing || !post) return;
    setSummarizing(true);
    setError("");
    try {
      const res = await summarizePost(post.id);
      setAiSummary(res.data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setSummarizing(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await updatePost(post.id, {
        title: editTitle,
        content: editContent,
        image: editImage,
        imageFile: editImageFile,
      });
      setPost(res.data.post);
      setEditImageFile(null);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (isModRemove) => {
    const label = isModRemove
      ? "remove this post as moderator"
      : "delete this post";
    if (!window.confirm(`Are you sure you want to ${label}?`)) return;
    try {
      if (isModRemove) {
        await moderateDeletePost(post.id);
      } else {
        await deletePost(post.id);
      }
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-muted">Loading post...</div>
    );
  }

  if (!post) {
    return (
      <div className="p-8 text-center rounded-xl neferu-card text-sm text-red-700">
        {error || "Post not found."}
      </div>
    );
  }

  const communityName =
    typeof post.community === "object" ? post.community?.name : post.community;
  const communityCreator =
    typeof post.community === "object" ? post.community?.creator : null;
  const authorName =
    typeof post.author === "object" ? post.author?.username : post.author;
  const authorAvatar =
    typeof post.author === "object" ? post.author?.avatar : "";
  const authorId =
    typeof post.author === "object" ? post.author?.id : post.author;
  const isAuthor = Boolean(user && String(user.id) === String(authorId));
  const isMod = Boolean(
    user && communityCreator && String(user.id) === String(communityCreator)
  );

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="neferu-card rounded-xl overflow-hidden">
        <div className="h-1 w-full neferu-frieze" />

        <div className="p-6">
          <div className="flex items-center justify-between text-xs text-muted mb-3 gap-2">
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
                    onClick={() => setEditing((v) => !v)}
                    className="text-stone hover:text-lapis cursor-pointer"
                  >
                    {editing ? "Cancel" : "Edit"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(isMod && !isAuthor)}
                  className="text-red-600 hover:underline cursor-pointer"
                >
                  {isMod && !isAuthor ? "Remove" : "Delete"}
                </button>
              </div>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="space-y-3 mt-3">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                maxLength={200}
                className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
              />
              <textarea
                rows="5"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
              />
              <input
                type="text"
                value={editImage}
                onChange={(e) => {
                  setEditImage(e.target.value);
                  setEditImageFile(null);
                }}
                placeholder="Image URL (optional)"
                className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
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
                  className="px-4 py-1.5 rounded-full border border-border text-xs text-stone hover:text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold text-ink mb-3">
                {post.title}
              </h1>
              {post.content && (
                <p className="text-sm text-stone leading-relaxed mb-4 whitespace-pre-line">
                  {post.content}
                </p>
              )}
              {post.image && (
                <img
                  src={resolveAvatarUrl(post.image)}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[500px] object-cover rounded-lg border border-border mb-4"
                />
              )}
            </>
          )}

          {isLoggedIn ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center bg-papyrus border border-border rounded-full px-3 py-1 gap-2 text-sm">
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
                  >
                    ▼
                  </button>
                </div>

                <button
                  type="button"
                  disabled={summarizing}
                  onClick={handleSummarize}
                  className="px-4 py-1.5 rounded-full bg-gold-soft hover:bg-gold/20 border border-gold/40 text-gold-deep text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
                >
                  {summarizing ? "Summarizing..." : "AI Summary"}
                </button>
              </div>

              {aiSummary && (
                <div className="p-4 rounded-lg bg-gold-soft border border-gold/35 text-sm text-ink">
                  <div className="font-display text-xs uppercase tracking-[0.16em] text-gold-deep mb-1 font-semibold">
                    AI Summary
                  </div>
                  {aiSummary}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted italic mt-2">
              Sign in to vote, summarize, or join the discussion.
            </p>
          )}
        </div>
      </div>

      <CommentSection
        postId={postId}
        comments={comments}
        isLoggedIn={isLoggedIn}
        isMod={isMod}
        currentUserId={user?.id}
        onChanged={loadComments}
      />
    </div>
  );
}
