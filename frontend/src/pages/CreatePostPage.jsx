import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createPost, getCommunities, joinCommunity } from "../services/api";

export function CreatePostPage() {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);

  const [communities, setCommunities] = useState([]);
  const [communityId, setCommunityId] = useState(
    searchParams.get("community") || ""
  );
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    getCommunities()
      .then((res) => setCommunities(res.data.communities || []))
      .catch((err) => setError(err.message));
  }, [isLoggedIn]);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const selectedCommunity = communities.find(
    (c) => String(c.id) === String(communityId)
  );

  const handleFileChange = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (JPEG, PNG, GIF, or WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image file cannot exceed 5MB.");
      return;
    }
    setError("");
    setImageFile(file);
    setImageUrl("");
  };

  const handleClearFile = () => {
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleQuickJoin = async () => {
    if (!selectedCommunity) return;
    setJoining(true);
    setError("");
    try {
      const res = await joinCommunity(selectedCommunity.id);
      setCommunities((prev) =>
        prev.map((c) =>
          c.id === selectedCommunity.id ? res.data.community : c
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setJoining(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!communityId) {
      setError("Please choose a community for your post.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createPost({
        communityId,
        title,
        content,
        image: imageUrl.trim(),
        imageFile,
      });
      navigate(`/post/${res.data.post.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="neferu-card rounded-xl p-8 text-center space-y-3">
        <h1 className="font-display text-xl font-bold text-ink">
          Sign in to create a post
        </h1>
        <p className="text-sm text-muted">
          You need a Neferu account to publish posts in communities.
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white font-medium text-sm transition"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const activePreview = previewUrl || imageUrl.trim();

  return (
    <form
      onSubmit={handleSubmit}
      className="neferu-card rounded-xl overflow-hidden"
    >
      <div className="h-1 w-full neferu-frieze" />

      <div className="p-6 space-y-4">
        <div>
          <span className="font-display text-[11px] uppercase tracking-[0.2em] text-gold-deep">
            New Publication
          </span>
          <h1 className="font-display text-xl font-bold text-ink mt-0.5">
            Create a Post
          </h1>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={communityId}
            onChange={(e) => setCommunityId(e.target.value)}
            required
            className="w-full sm:w-72 px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink focus:outline-none focus:border-lapis focus:bg-surface"
          >
            <option value="">Choose a community</option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                r/{c.name} {c.isJoined ? "(Joined)" : "(Not joined)"}
              </option>
            ))}
          </select>

          {selectedCommunity && !selectedCommunity.isJoined && (
            <button
              type="button"
              onClick={handleQuickJoin}
              disabled={joining}
              className="px-4 py-2 rounded-full bg-gold-soft hover:bg-gold/20 border border-gold/40 text-gold-deep text-xs font-medium cursor-pointer disabled:opacity-50 transition"
            >
              {joining
                ? "Joining..."
                : `Join r/${selectedCommunity.name} to post`}
            </button>
          )}
        </div>

        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={200}
          className="w-full px-4 py-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
        />

        <textarea
          rows="5"
          placeholder="Write your post (optional if attaching an image)"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={10000}
          className="w-full px-4 py-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
        />

        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
            className="hidden"
          />
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className="border-2 border-dashed border-border rounded-lg p-6 text-center text-sm text-muted hover:border-lapis/50 hover:bg-lapis-soft/40 cursor-pointer transition"
          >
            {imageFile ? (
              <div className="space-y-1">
                <p className="text-lapis font-medium">{imageFile.name}</p>
                <p className="text-xs text-muted">
                  Click or drop another image to replace
                </p>
              </div>
            ) : (
              <p>
                Click or drag &amp; drop to attach an image (JPEG, PNG, GIF,
                WEBP — max 5MB)
              </p>
            )}
          </div>

          {!imageFile && (
            <input
              type="url"
              placeholder="...or paste an image URL (optional)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-papyrus border border-border text-xs text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
            />
          )}

          {activePreview && (
            <div className="relative inline-block">
              <img
                src={activePreview}
                alt="Preview"
                className="max-h-64 rounded-lg border border-border object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  handleClearFile();
                  setImageUrl("");
                }}
                className="mt-2 block text-xs text-red-600 hover:underline cursor-pointer"
              >
                Remove image
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white font-medium text-sm cursor-pointer disabled:opacity-50 transition"
          >
            {submitting ? "Publishing..." : "Publish Post"}
          </button>
        </div>
      </div>
    </form>
  );
}
