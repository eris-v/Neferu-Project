import { useEffect, useRef, useState } from "react";
import { searchUsers } from "../services/api";
import { formatTime } from "../utils/formatTime";
import UserAvatar from "./UserAvatar";

export function getRoomDisplayName(room, currentUserId) {
  if (!room) return "";
  if (room.name?.trim()) return room.name.trim();
  const others = (room.members || []).filter(
    (m) => String(m._id || m.id || m) !== String(currentUserId)
  );
  if (others.length > 0) {
    return others
      .map((m) => (typeof m === "object" ? `u/${m.username}` : String(m)))
      .join(", ");
  }
  return room.isGroup ? "Group Chat" : "Direct Message";
}

export default function ChatWindow({
  room,
  messages = [],
  currentUserId,
  onSend,
  onAddMember,
  onLeaveGroup,
}) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [showAddMember, setShowAddMember] = useState(false);
  const [memberQuery, setMemberQuery] = useState("");
  const [memberResults, setMemberResults] = useState([]);
  const [addingMember, setAddingMember] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, room?._id]);

  useEffect(() => {
    setShowAddMember(false);
    setMemberQuery("");
    setMemberResults([]);
    setError("");
  }, [room?._id]);

  useEffect(() => {
    const trimmed = memberQuery.trim();
    if (!showAddMember || !trimmed) {
      setMemberResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchUsers(trimmed)
        .then((res) => {
          if (cancelled) return;
          const existingIds = new Set(
            (room?.members || []).map((m) => String(m._id || m.id || m))
          );
          const filtered = (res.data?.users || []).filter(
            (u) => !existingIds.has(String(u.id))
          );
          setMemberResults(filtered);
        })
        .catch(() => {
          if (!cancelled) setMemberResults([]);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [memberQuery, showAddMember, room?.members]);

  if (!room) {
    return (
      <section className="neferu-card rounded-xl h-[540px] flex flex-col items-center justify-center p-8 text-center">
        <img
          src="/neferu-mark.png"
          alt="Neferu"
          className="h-12 w-auto opacity-80 mb-3"
        />
        <h2 className="font-display text-base font-semibold text-ink">
          Select a Conversation
        </h2>
        <p className="text-xs text-muted mt-1 max-w-xs">
          Choose an existing direct message or group chat from the left, or
          start a new conversation.
        </p>
      </section>
    );
  }

  const title = getRoomDisplayName(room, currentUserId);
  const members = room.members || [];

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    setError("");
    setSending(true);
    try {
      await onSend(trimmed);
      setBody("");
    } catch (err) {
      setError(err.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  }

  async function handlePickMember(userToAdd) {
    if (!onAddMember || addingMember) return;
    setAddingMember(true);
    setError("");
    try {
      await onAddMember(room._id, userToAdd.id);
      setMemberQuery("");
      setMemberResults([]);
      setShowAddMember(false);
    } catch (err) {
      setError(err.message || "Failed to add member.");
    } finally {
      setAddingMember(false);
    }
  }

  return (
    <section className="neferu-card rounded-xl h-[540px] flex flex-col overflow-hidden">

      <div className="px-5 py-3.5 border-b border-border bg-papyrus/60 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-semibold text-base text-ink truncate">
              {title}
            </h2>
            {room.isGroup && (
              <span className="px-2 py-0.5 rounded-full bg-gold-soft border border-gold/35 text-[10px] font-semibold uppercase tracking-wider text-gold-deep shrink-0">
                Group · {members.length}
              </span>
            )}
          </div>
          <p className="text-xs text-muted truncate mt-0.5">
            {members
              .map((m) => (typeof m === "object" ? `u/${m.username}` : ""))
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>

        {room.isGroup && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAddMember((v) => !v)}
              className="px-3 py-1 rounded-full border border-border-strong bg-surface hover:border-lapis hover:text-lapis text-xs font-medium text-stone cursor-pointer transition"
            >
              {showAddMember ? "Close" : "+ Add Member"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Leave this group chat?")) {
                  onLeaveGroup?.(room._id);
                }
              }}
              className="px-3 py-1 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-medium text-red-700 cursor-pointer transition"
            >
              Leave
            </button>
          </div>
        )}
      </div>

      {room.isGroup && showAddMember && (
        <div className="px-5 py-3 border-b border-border bg-gold-soft/40 space-y-2">
          <input
            type="text"
            value={memberQuery}
            onChange={(e) => setMemberQuery(e.target.value)}
            placeholder="Search username to add to group..."
            className="w-full px-3 py-1.5 rounded-lg bg-surface border border-border text-xs text-ink placeholder-muted focus:outline-none focus:border-lapis"
          />
          {memberResults.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {memberResults.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={addingMember}
                  onClick={() => handlePickMember(u)}
                  className="px-2.5 py-1 rounded-full bg-surface border border-border hover:border-lapis text-xs text-ink hover:text-lapis cursor-pointer transition"
                >
                  + u/{u.username}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-papyrus/30">
        {messages.length === 0 ? (
          <p className="text-xs text-muted text-center py-10">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((m) => {
            const senderObj = typeof m.senderId === "object" ? m.senderId : null;
            const senderId = senderObj?._id || senderObj?.id || m.senderId;
            const isMine = String(senderId) === String(currentUserId);
            const senderName = senderObj?.username || "Member";
            const senderAvatar = senderObj?.avatar || "";

            return (
              <div
                key={m._id}
                className={`flex items-end gap-2 ${
                  isMine ? "justify-end" : "justify-start"
                }`}
              >
                {!isMine && (
                  <UserAvatar
                    src={senderAvatar}
                    username={senderName}
                    size="sm"
                  />
                )}
                <div
                  className={`flex flex-col max-w-[78%] ${
                    isMine ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-muted mb-0.5 px-1">
                    {!isMine && (
                      <span className="font-semibold text-stone">
                        u/{senderName}
                      </span>
                    )}
                    {m.createdAt && <span>{formatTime(m.createdAt)}</span>}
                  </div>
                  <div
                    className={`rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap break-words ${
                      isMine
                        ? "bg-lapis text-white rounded-br-sm"
                        : "bg-surface border border-border text-ink rounded-bl-sm"
                    }`}
                  >
                    {m.body}
                  </div>
                </div>
                {isMine && (
                  <UserAvatar
                    src={senderAvatar}
                    username={senderName}
                    size="sm"
                  />
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="px-4 py-3 border-t border-border bg-surface flex items-center gap-2.5"
      >
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message..."
          maxLength={4000}
          className="flex-1 px-4 py-2 rounded-full bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="px-5 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-sm font-medium cursor-pointer disabled:opacity-50 transition"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="px-4 py-1.5 text-xs text-red-700 bg-red-50 border-t border-red-200"
        >
          {error}
        </p>
      )}
    </section>
  );
}
