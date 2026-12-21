import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  createChatRoom,
  getUserProfile,
  updateMyProfile,
} from "../services/api";
import { PostCard } from "./HomeFeedPage";
import TwoFactorSettings from "../components/TwoFactorSettings";
import UserAvatar from "../components/UserAvatar";
import { formatTime } from "../utils/formatTime";

export default function UserProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user, isLoggedIn, updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [activeTab, setActiveTab] = useState("posts");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [startingChat, setStartingChat] = useState(false);
  const avatarInputRef = useRef(null);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview("");
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setEditing(false);
    setSaveMessage("");

    getUserProfile(username)
      .then((res) => {
        if (cancelled) return;
        const loaded = res.data.user;
        setProfile(loaded);
        setPosts(res.data.posts || []);
        setComments(res.data.comments || []);
        setBio(loaded.bio || "");
        setAvatar(loaded.avatar || "");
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
  }, [username, isLoggedIn]);

  const isOwnProfile = Boolean(
    user &&
      profile &&
      user.username?.toLowerCase() === profile.username?.toLowerCase()
  );

  const handleAvatarFileChange = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image (JPEG, PNG, GIF, or WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile picture cannot exceed 5MB.");
      return;
    }
    setError("");
    setAvatarFile(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaveMessage("");
    try {
      const res = await updateMyProfile({
        bio,
        avatar: avatar.trim(),
        avatarFile,
      });
      setProfile(res.data.user);
      setAvatar(res.data.user.avatar || "");
      setAvatarFile(null);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
      updateUser({ bio: res.data.user.bio, avatar: res.data.user.avatar });
      setEditing(false);
      setSaveMessage("Profile updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStartDirectMessage = async () => {
    if (!profile || startingChat) return;
    setStartingChat(true);
    setError("");
    try {
      const res = await createChatRoom({
        memberIds: [profile.id],
        isGroup: false,
      });
      const room = res.data?.room;
      navigate(room?._id ? `/chat?room=${room._id}` : "/chat");
    } catch (err) {
      setError(err.message);
    } finally {
      setStartingChat(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8 text-center rounded-xl neferu-card text-sm text-red-700">
        {error || "User not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="neferu-card rounded-xl overflow-hidden">
        <div className="h-1.5 w-full neferu-frieze" />

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <UserAvatar
                src={editing ? avatarPreview || avatar : profile.avatar}
                username={profile.username}
                size="lg"
                className="border-2 border-gold/50"
              />
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">
                  u/{profile.username}
                </h1>
                {profile.createdAt && (
                  <p className="text-xs text-muted mt-0.5">
                    Joined {new Date(profile.createdAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </div>

            {isOwnProfile ? (
              <button
                type="button"
                onClick={() => {
                  setEditing((v) => !v);
                  setError("");
                  setSaveMessage("");
                }}
                className="px-4 py-1.5 rounded-full border border-border-strong text-ink hover:border-lapis hover:text-lapis text-xs font-medium cursor-pointer transition"
              >
                {editing ? "Cancel" : "Edit Profile"}
              </button>
            ) : (
              isLoggedIn && (
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={handleStartDirectMessage}
                  className="px-4 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
                >
                  {startingChat ? "Opening..." : "Message"}
                </button>
              )
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {saveMessage && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              {saveMessage}
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs text-muted mb-1">
                  Bio (max 300 characters)
                </label>
                <textarea
                  rows="3"
                  maxLength={300}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others a bit about yourself..."
                  className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs text-muted">
                  Profile Picture (upload an image or paste a URL)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={(e) => handleAvatarFileChange(e.target.files?.[0])}
                    className="block text-xs text-muted file:mr-3 file:py-1.5 file:px-3.5 file:rounded-full file:border file:border-border file:bg-cream file:text-ink file:font-medium file:cursor-pointer"
                  />
                  {(avatarFile || avatar) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarFile(null);
                        setAvatar("");
                        if (avatarInputRef.current)
                          avatarInputRef.current.value = "";
                      }}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Remove picture
                    </button>
                  )}
                </div>
                {!avatarFile && (
                  <input
                    type="text"
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    placeholder="Or paste an image URL (https://...)"
                    className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
                  />
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-stone whitespace-pre-line">
              {profile.bio || "No bio yet."}
            </p>
          )}
        </div>
      </div>

      {isOwnProfile && (
        <TwoFactorSettings
          enabled={Boolean(user?.twoFactorEnabled)}
          onStatusChange={(enabled) => updateUser({ twoFactorEnabled: enabled })}
        />
      )}

      <div className="flex items-center gap-2 pb-2 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab("posts")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium cursor-pointer transition ${
            activeTab === "posts"
              ? "bg-lapis-soft text-lapis"
              : "text-stone hover:bg-cream hover:text-ink"
          }`}
        >
          Posts ({posts.length})
        </button>
        {isLoggedIn && (
          <button
            type="button"
            onClick={() => setActiveTab("comments")}
            className={`px-4 py-1.5 rounded-full text-sm font-medium cursor-pointer transition ${
              activeTab === "comments"
                ? "bg-lapis-soft text-lapis"
                : "text-stone hover:bg-cream hover:text-ink"
            }`}
          >
            Comments ({comments.length})
          </button>
        )}
      </div>

      {activeTab === "posts" ? (
        posts.length === 0 ? (
          <p className="text-sm text-muted text-center py-6">No posts yet.</p>
        ) : (
          <div className="space-y-3.5">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isLoggedIn={isLoggedIn}
                isAuthor={isOwnProfile}
                isMod={Boolean(
                  user &&
                    post.community?.creator &&
                    String(user.id) === String(post.community.creator)
                )}
                onUpdated={(updated) =>
                  setPosts((prev) =>
                    prev.map((p) => (p.id === updated.id ? updated : p))
                  )
                }
                onDeleted={(deletedId) =>
                  setPosts((prev) => prev.filter((p) => p.id !== deletedId))
                }
              />
            ))}
          </div>
        )
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted text-center py-6">No comments yet.</p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <div key={c.id} className="p-4 rounded-xl neferu-card space-y-1">
              <div className="text-xs text-muted flex items-center gap-2">
                <span>Commented on</span>
                {c.post ? (
                  <Link
                    to={`/post/${c.post.id}`}
                    className="text-lapis font-medium hover:underline"
                  >
                    {c.post.title}
                  </Link>
                ) : (
                  <span>a post</span>
                )}
                <span className="text-border-strong">·</span>
                <span>{formatTime(c.createdAt)}</span>
              </div>
              <p className="text-sm text-ink whitespace-pre-line">
                {c.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
