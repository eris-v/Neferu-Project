import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { searchUsers } from "../services/api";
import {
  addChatRoomMembers,
  createChatRoom,
  createChatSocket,
  leaveChatRoom,
  listChatMessages,
  listChatRooms,
  sendChatMessage,
} from "../services/chatService";
import ChatWindow, { getRoomDisplayName } from "../components/ChatWindow";
import UserAvatar from "../components/UserAvatar";

export default function ChatPage() {
  const { user, isLoggedIn } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRoomParam = searchParams.get("room");

  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [error, setError] = useState("");

  const [showNewChat, setShowNewChat] = useState(false);
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [userResults, setUserResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [creating, setCreating] = useState(false);

  const socketRef = useRef(null);
  const activeRoomIdRef = useRef(null);

  useEffect(() => {
    activeRoomIdRef.current = activeRoom?._id || null;
  }, [activeRoom?._id]);

  const refreshRooms = useCallback(
    async (preferRoomId = null) => {
      const res = await listChatRooms();
      const list = res.data?.rooms || [];
      setRooms(list);

      const targetId =
        preferRoomId || activeRoomIdRef.current || initialRoomParam;
      if (targetId) {
        const match = list.find((r) => String(r._id) === String(targetId));
        if (match) {
          setActiveRoom(match);
          return list;
        }
      }
      if (!activeRoomIdRef.current && list.length > 0) {
        setActiveRoom(list[0]);
      }
      return list;
    },
    [initialRoomParam]
  );

  useEffect(() => {
    if (!isLoggedIn) {
      setLoadingRooms(false);
      return;
    }

    setLoadingRooms(true);
    refreshRooms(initialRoomParam)
      .catch((err) => setError(err.message || "Failed to load chat rooms."))
      .finally(() => setLoadingRooms(false));

    const socket = createChatSocket();
    socketRef.current = socket;

    socket.on("chat:message", (msg) => {
      if (String(msg.roomId) === String(activeRoomIdRef.current)) {
        setMessages((prev) =>
          prev.some((m) => String(m._id) === String(msg._id))
            ? prev
            : [...prev, msg]
        );
      }

      setRooms((prev) => {
        const idx = prev.findIndex((r) => String(r._id) === String(msg.roomId));
        if (idx <= 0) return prev;
        const next = [...prev];
        const [moved] = next.splice(idx, 1);
        return [moved, ...next];
      });
    });

    socket.on("chat:room-updated", (updatedRoom) => {
      if (!updatedRoom?._id) return;
      setRooms((prev) => {
        const exists = prev.some(
          (r) => String(r._id) === String(updatedRoom._id)
        );
        if (exists) {
          return prev.map((r) =>
            String(r._id) === String(updatedRoom._id) ? updatedRoom : r
          );
        }
        return [updatedRoom, ...prev];
      });
      if (String(activeRoomIdRef.current) === String(updatedRoom._id)) {
        setActiveRoom(updatedRoom);
      }
    });

    socket.connect();

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isLoggedIn, refreshRooms, initialRoomParam]);

  useEffect(() => {
    if (!isLoggedIn || !activeRoom?._id) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    listChatMessages(activeRoom._id)
      .then((res) => {
        if (!cancelled) setMessages(res.data?.messages || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load messages.");
      });

    socketRef.current?.emit("chat:join", activeRoom._id, (ack) => {
      if (ack && !ack.success && !cancelled) setError(ack.message);
    });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, activeRoom?._id]);

  useEffect(() => {
    const trimmed = userQuery.trim();
    if (!showNewChat || !trimmed) {
      setUserResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      searchUsers(trimmed)
        .then((res) => {
          if (cancelled) return;
          const pickedIds = new Set(selectedUsers.map((u) => String(u.id)));
          const filtered = (res.data?.users || []).filter(
            (u) =>
              String(u.id) !== String(user?.id) && !pickedIds.has(String(u.id))
          );
          setUserResults(filtered);
        })
        .catch(() => {
          if (!cancelled) setUserResults([]);
        });
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userQuery, showNewChat, selectedUsers, user?.id]);

  const handleSelectRoom = (room) => {
    setActiveRoom(room);
    setSearchParams({ room: room._id });
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setError("");

    if (selectedUsers.length === 0) {
      setError("Search and select at least one user.");
      return;
    }

    if (isGroupMode && !groupName.trim()) {
      setError("Please enter a name for the group chat.");
      return;
    }

    setCreating(true);
    try {
      const res = await createChatRoom({
        name: isGroupMode ? groupName.trim() : "",
        memberIds: selectedUsers.map((u) => u.id),
        isGroup: isGroupMode || selectedUsers.length > 1,
      });
      const created = res.data?.room;
      setGroupName("");
      setUserQuery("");
      setUserResults([]);
      setSelectedUsers([]);
      setShowNewChat(false);
      await refreshRooms(created?._id);
      if (created) {
        setActiveRoom(created);
        setSearchParams({ room: created._id });
      }
    } catch (err) {
      setError(err.message || "Could not create chat.");
    } finally {
      setCreating(false);
    }
  };

  const handleSend = (body) => {
    if (!activeRoom?._id) return Promise.reject(new Error("No room selected."));

    const socket = socketRef.current;
    if (socket?.connected) {
      return new Promise((resolve, reject) => {
        socket.emit("chat:send", { roomId: activeRoom._id, body }, (ack) => {
          if (ack?.success) {
            setMessages((prev) =>
              prev.some((m) => String(m._id) === String(ack.message._id))
                ? prev
                : [...prev, ack.message]
            );
            resolve(ack.message);
          } else {
            reject(new Error(ack?.message || "Failed to send message."));
          }
        });
      });
    }

    return sendChatMessage(activeRoom._id, body).then((res) => {
      const msg = res.data?.message;
      if (msg) {
        setMessages((prev) =>
          prev.some((m) => String(m._id) === String(msg._id))
            ? prev
            : [...prev, msg]
        );
      }
      return msg;
    });
  };

  const handleAddMember = async (roomId, memberId) => {
    const res = await addChatRoomMembers(roomId, { memberIds: [memberId] });
    const updated = res.data?.room;
    if (updated) {
      setActiveRoom(updated);
      setRooms((prev) =>
        prev.map((r) => (String(r._id) === String(updated._id) ? updated : r))
      );
    }
  };

  const handleLeaveGroup = async (roomId) => {
    setError("");
    try {
      await leaveChatRoom(roomId);
      setRooms((prev) => prev.filter((r) => String(r._id) !== String(roomId)));
      setActiveRoom(null);
      setSearchParams({});
    } catch (err) {
      setError(err.message || "Could not leave group.");
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="neferu-card rounded-xl p-8 text-center space-y-3">
        <img
          src="/neferu-mark.png"
          alt="Neferu"
          className="h-12 w-auto mx-auto"
        />
        <h1 className="font-display text-xl font-bold text-ink">
          Sign in to use Neferu Chat
        </h1>
        <p className="text-sm text-muted">
          Send direct messages and create real-time group chats with other
          members.
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-sm font-medium transition"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <span className="font-display text-[11px] uppercase tracking-[0.2em] text-gold-deep">
            Real-Time Chat
          </span>
          <h1 className="font-display text-2xl font-bold text-ink">
            Messages &amp; Group Chats
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowNewChat((v) => !v);
            setError("");
          }}
          className="px-4 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold cursor-pointer transition"
        >
          {showNewChat ? "Close" : "+ New Chat / Group"}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {showNewChat && (
        <form
          onSubmit={handleCreateRoom}
          className="neferu-card rounded-xl p-5 space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsGroupMode(false);
                setSelectedUsers((prev) => prev.slice(0, 1));
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                !isGroupMode
                  ? "bg-lapis-soft text-lapis"
                  : "text-stone hover:bg-cream"
              }`}
            >
              Direct Message
            </button>
            <button
              type="button"
              onClick={() => setIsGroupMode(true)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                isGroupMode
                  ? "bg-lapis-soft text-lapis"
                  : "text-stone hover:bg-cream"
              }`}
            >
              Group Chat
            </button>
          </div>

          {isGroupMode && (
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g. Design Guild)"
              maxLength={80}
              required
              className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
            />
          )}

          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-soft border border-gold/40 text-xs font-medium text-gold-deep"
                >
                  u/{u.username}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedUsers((prev) =>
                        prev.filter((item) => item.id !== u.id)
                      )
                    }
                    className="hover:text-red-600 cursor-pointer"
                    aria-label={`Remove ${u.username}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <input
            type="text"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
            placeholder={
              isGroupMode
                ? "Search users by username to add to group..."
                : "Search a username to message..."
            }
            className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
          />

          {userResults.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {userResults.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    if (isGroupMode) {
                      setSelectedUsers((prev) => [...prev, u]);
                    } else {
                      setSelectedUsers([u]);
                    }
                    setUserQuery("");
                    setUserResults([]);
                  }}
                  className="px-3 py-1 rounded-full bg-surface border border-border hover:border-lapis hover:text-lapis text-xs text-ink cursor-pointer transition"
                >
                  + u/{u.username}
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewChat(false)}
              className="px-4 py-1.5 rounded-full border border-border text-xs text-stone hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || selectedUsers.length === 0}
              className="px-5 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold disabled:opacity-50 cursor-pointer transition"
            >
              {creating
                ? "Starting..."
                : isGroupMode
                ? "Create Group Chat"
                : "Start Direct Message"}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <aside className="neferu-card rounded-xl p-3 h-[540px] flex flex-col overflow-hidden">
          <div className="px-2 pb-2.5 mb-2 border-b border-border flex items-center justify-between">
            <span className="font-display text-xs uppercase tracking-[0.16em] text-gold-deep font-semibold">
              Conversations ({rooms.length})
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1">
            {loadingRooms ? (
              <p className="text-xs text-muted p-3 text-center">
                Loading conversations...
              </p>
            ) : rooms.length === 0 ? (
              <p className="text-xs text-muted p-4 text-center">
                No conversations yet. Click <strong>+ New Chat / Group</strong>{" "}
                above to start one.
              </p>
            ) : (
              rooms.map((r) => {
                const active = String(activeRoom?._id) === String(r._id);
                const label = getRoomDisplayName(r, user?.id);
                const otherMember = (r.members || []).find(
                  (m) => String(m._id || m.id || m) !== String(user?.id)
                );
                return (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => handleSelectRoom(r)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition cursor-pointer flex items-center gap-2.5 ${
                      active
                        ? "bg-lapis-soft text-lapis"
                        : "hover:bg-cream text-ink"
                    }`}
                  >
                    <UserAvatar
                      src={!r.isGroup ? otherMember?.avatar : ""}
                      username={
                        !r.isGroup
                          ? otherMember?.username || label
                          : r.name || "G"
                      }
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">
                          {label}
                        </span>
                        {r.isGroup && (
                          <span className="px-1.5 py-0.5 rounded bg-gold-soft text-[10px] font-semibold text-gold-deep shrink-0">
                            Group
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted truncate mt-0.5">
                        {r.members?.length || 0}{" "}
                        {r.members?.length === 1 ? "member" : "members"}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className="md:col-span-2">
          <ChatWindow
            room={activeRoom}
            messages={messages}
            currentUserId={user?.id}
            onSend={handleSend}
            onAddMember={handleAddMember}
            onLeaveGroup={handleLeaveGroup}
          />
        </div>
      </div>
    </div>
  );
}
