import { useState } from "react";
import { Link } from "react-router-dom";
import {
  createComment,
  deleteComment,
  moderateDeleteComment,
  updateComment,
} from "../services/hagarApi";
import { formatTime } from "../utils/formatTime";
import UserAvatar from "./UserAvatar";

function CommentItem({
  comment,
  postId,
  isMod,
  currentUserId,
  onChanged,
  depth = 0,
}) {
  const authorId =
    typeof comment.author === "object" ? comment.author?.id : comment.author;
  const authorName =
    typeof comment.author === "object"
      ? comment.author?.username
      : comment.author;
  const authorAvatar =
    typeof comment.author === "object" ? comment.author?.avatar : "";
  const isAuthor = Boolean(
    currentUserId && String(authorId) === String(currentUserId)
  );

  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setBusy(true);
    setError("");
    try {
      await createComment(postId, {
        content: replyText.trim(),
        parentComment: comment.id,
      });
      setReplyText("");
      setReplying(false);
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!editText.trim()) return;
    setBusy(true);
    setError("");
    try {
      await updateComment(comment.id, { content: editText.trim() });
      setEditing(false);
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const modRemoval = isMod && !isAuthor;
    const label = modRemoval
      ? "remove this comment as moderator"
      : "delete this comment (and its replies)";
    if (!window.confirm(`Are you sure you want to ${label}?`)) return;
    setBusy(true);
    setError("");
    try {
      if (modRemoval) {
        await moderateDeleteComment(comment.id);
      } else {
        await deleteComment(comment.id);
      }
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`mt-4 ${
        depth > 0 ? "ml-5 pl-4 border-l-2 border-border" : ""
      }`}
    >
      <div className="text-xs text-muted mb-1 flex items-center gap-2">
        {authorName ? (
          <Link
            to={`/u/${authorName}`}
            className="inline-flex items-center gap-1.5 font-semibold text-lapis hover:underline"
          >
            <UserAvatar src={authorAvatar} username={authorName} size="xs" />
            <span>u/{authorName}</span>
          </Link>
        ) : (
          <span className="font-semibold text-ink">u/unknown</span>
        )}
        <span className="text-border-strong">·</span>
        <span>{formatTime(comment.createdAt)}</span>
      </div>

      {error && <div className="mb-2 text-xs text-red-600">{error}</div>}

      {editing ? (
        <form onSubmit={handleEdit} className="space-y-2 mb-2">
          <textarea
            rows="2"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            required
            className="w-full p-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-3 py-1 rounded-full bg-lapis text-white text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setEditText(comment.content);
              }}
              className="px-3 py-1 rounded-full border border-border text-xs text-stone hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-ink mb-2 whitespace-pre-line">
          {comment.content}
        </p>
      )}

      <div className="flex items-center gap-3 text-xs text-muted">
        <button
          type="button"
          onClick={() => setReplying((v) => !v)}
          className="hover:text-lapis font-medium cursor-pointer"
        >
          Reply
        </button>
        {isAuthor && (
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="hover:text-lapis cursor-pointer"
          >
            Edit
          </button>
        )}
        {(isAuthor || isMod) && (
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="text-red-600 hover:underline cursor-pointer disabled:opacity-50"
          >
            {isMod && !isAuthor ? "Remove" : "Delete"}
          </button>
        )}
      </div>

      {replying && (
        <form onSubmit={handleReply} className="mt-2 space-y-2">
          <textarea
            rows="2"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={`Reply to u/${authorName || "user"}...`}
            required
            className="w-full p-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="px-3.5 py-1 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              {busy ? "Replying..." : "Reply"}
            </button>
            <button
              type="button"
              onClick={() => {
                setReplying(false);
                setReplyText("");
              }}
              className="px-3 py-1 rounded-full border border-border text-xs text-stone hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {comment.replies?.map((reply) => (
        <CommentItem
          key={reply.id}
          comment={reply}
          postId={postId}
          isMod={isMod}
          currentUserId={currentUserId}
          onChanged={onChanged}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}

export default function CommentSection({
  postId,
  comments,
  isLoggedIn,
  isMod,
  currentUserId,
  onChanged,
}) {
  const [newComment, setNewComment] = useState("");
  const [commenting, setCommenting] = useState(false);
  const [error, setError] = useState("");

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommenting(true);
    setError("");
    try {
      await createComment(postId, { content: newComment.trim() });
      setNewComment("");
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setCommenting(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="p-6 text-center rounded-xl neferu-card text-sm text-muted">
        Please{" "}
        <Link to="/login" className="text-lapis hover:underline font-medium">
          sign in
        </Link>{" "}
        to read and post comments.
      </div>
    );
  }

  return (
    <div className="neferu-card rounded-xl p-6">
      <h2 className="font-display text-xs uppercase tracking-[0.18em] text-gold-deep font-semibold mb-3">
        Comments
      </h2>

      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleAddComment}>
        <textarea
          rows="3"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment..."
          required
          className="w-full p-3 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
        />
        <div className="flex justify-end mt-2">
          <button
            type="submit"
            disabled={commenting}
            className="px-4 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-medium cursor-pointer disabled:opacity-50 transition"
          >
            {commenting ? "Posting..." : "Comment"}
          </button>
        </div>
      </form>

      <div className="mt-6">
        {comments.length === 0 ? (
          <p className="text-sm text-muted text-center py-4">
            No comments yet. Start the conversation!
          </p>
        ) : (
          comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              postId={postId}
              isMod={isMod}
              currentUserId={currentUserId}
              onChanged={onChanged}
            />
          ))
        )}
      </div>
    </div>
  );
}
