import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { createCommunity, getCommunities } from "../services/api";
import ThemeToggle from "./ThemeToggle";
import UserAvatar from "./UserAvatar";

export default function Layout({ children }) {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState("");
  const [communities, setCommunities] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadCommunities = () => {
    getCommunities()
      .then((res) => setCommunities(res.data.communities || []))
      .catch(() => setCommunities([]));
  };

  useEffect(() => {
    loadCommunities();
  }, [isLoggedIn]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate("/search");
      return;
    }
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleCreateCommunity = async (e) => {
    e.preventDefault();
    setCreateError("");
    setCreating(true);
    try {
      const res = await createCommunity({
        name: newName,
        description: newDescription,
      });
      const created = res.data.community;
      setCommunities((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      setNewName("");
      setNewDescription("");
      setShowCreateModal(false);
      navigate(`/r/${created.name}`);
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isHome = location.pathname === "/";
  const isSearch = location.pathname === "/search";
  const isChat = location.pathname === "/chat";

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const sidebarContent = (
    <>
      <nav className="space-y-1 text-sm">
        <Link
          to="/"
          onClick={closeMobileMenu}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition ${
            isHome
              ? "bg-lapis-soft text-lapis"
              : "text-stone hover:bg-cream hover:text-ink"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <path d="M3 10.5L12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 9.5V20h14V9.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Home Feed
        </Link>

        <Link
          to="/search"
          onClick={closeMobileMenu}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition ${
            isSearch
              ? "bg-lapis-soft text-lapis"
              : "text-stone hover:bg-cream hover:text-ink"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          Explore
        </Link>

        {isLoggedIn && (
          <Link
            to="/chat"
            onClick={closeMobileMenu}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium transition ${
              isChat
                ? "bg-lapis-soft text-lapis"
                : "text-stone hover:bg-cream hover:text-ink"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M21 12a8 8 0 0 1-8 8H6l-3 2 1-4a8 8 0 1 1 17-6z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Messages &amp; Groups
          </Link>
        )}
      </nav>

      <div className="h-[1px] w-full neferu-hairline" />

      <div>
        <div className="flex items-center justify-between px-3 mb-2.5">
          <span className="font-display text-[11px] uppercase tracking-[0.18em] text-gold-deep font-semibold">
            Communities
          </span>
          {isLoggedIn && (
            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                setCreateError("");
                setShowCreateModal(true);
              }}
              className="text-xs font-medium text-lapis hover:underline cursor-pointer"
            >
              + New
            </button>
          )}
        </div>

        {communities.length === 0 ? (
          <p className="px-3 text-xs text-muted">No communities yet.</p>
        ) : (
          <ul className="space-y-0.5 text-sm">
            {communities.map((c) => {
              const active = location.pathname === `/r/${c.name}`;
              return (
                <li key={c.id}>
                  <Link
                    to={`/r/${c.name}`}
                    onClick={closeMobileMenu}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg truncate transition ${
                      active
                        ? "bg-gold-soft text-gold-deep font-medium"
                        : "text-stone hover:bg-cream hover:text-ink"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                    <span className="truncate">r/{c.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-papyrus text-ink font-sans">

      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between gap-3 px-4 h-16 max-w-7xl mx-auto">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-border text-stone hover:text-ink hover:border-gold transition cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="w-5 h-5"
                aria-hidden="true"
              >
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
            </button>

            <Link
              to="/"
              className="flex items-center gap-2.5 group shrink-0"
              title="Neferu"
            >
              <img
                src="/neferu-mark.png"
                alt="Neferu"
                className="h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-display font-bold text-xl tracking-[0.16em] text-gold-deep group-hover:text-lapis transition">
                NEFERU
              </span>
            </Link>
          </div>

          <form onSubmit={handleSearch} className="flex-1 max-w-lg mx-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search communities or people..."
              className="w-full px-4 py-1.5 rounded-full bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
            />
          </form>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <ThemeToggle />

            {isLoggedIn ? (
              <>
                <Link
                  to="/chat"
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                    isChat
                      ? "bg-lapis text-white"
                      : "border border-border text-stone hover:border-lapis/50 hover:text-lapis bg-surface"
                  }`}
                >
                  Chat
                </Link>
                <Link
                  to="/submit"
                  className="px-4 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-sm font-medium transition"
                >
                  + Create Post
                </Link>
                <Link
                  to={`/u/${user.username}`}
                  title={`u/${user.username}`}
                  className="rounded-full hover:ring-2 hover:ring-gold/40 transition"
                >
                  <UserAvatar
                    src={user.avatar}
                    username={user.username}
                    size="sm"
                    className="w-8 h-8"
                  />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-full border border-border text-muted hover:text-ink hover:border-border-strong text-xs font-medium transition cursor-pointer"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-1.5 rounded-full border border-border-strong text-ink hover:border-lapis hover:text-lapis text-sm font-medium transition"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-sm font-medium transition"
                >
                  Join
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="h-[1px] w-full neferu-hairline" />
      </header>

      <div className="max-w-7xl mx-auto flex">

        <aside className="hidden md:block w-60 shrink-0 border-r border-border min-h-[calc(100vh-4rem)] p-4 space-y-6 bg-surface/55">
          {sidebarContent}
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-ink/40 backdrop-blur-xs"
              onClick={closeMobileMenu}
            />
            <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-surface border-r border-border p-4 space-y-6 overflow-y-auto shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="font-display font-bold tracking-[0.16em] text-gold-deep">
                  NEFERU
                </span>
                <button
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Close navigation menu"
                  className="w-8 h-8 rounded-lg border border-border text-stone hover:text-ink flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              </div>
              {sidebarContent}
            </aside>
          </div>
        )}

        <main
          className={`flex-1 p-4 md:p-6 mx-auto w-full ${
            isChat ? "max-w-5xl" : "max-w-3xl"
          }`}
        >
          {children}
        </main>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface border border-border rounded-2xl overflow-hidden shadow-xl">
            <div className="h-1 w-full neferu-frieze" />
            <div className="p-6">
              <h2 className="font-display text-lg font-semibold text-ink tracking-wide mb-1">
                Create a Community
              </h2>
              <p className="text-xs text-muted mb-4">
                Choose a unique name (3–30 characters) for your community.
              </p>

              {createError && (
                <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreateCommunity} className="space-y-3">
                <input
                  type="text"
                  placeholder="Community name (e.g. architecture)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  minLength={3}
                  maxLength={30}
                  className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
                />
                <textarea
                  rows="3"
                  placeholder="Description (optional)"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  maxLength={500}
                  className="w-full px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-1.5 rounded-full border border-border text-stone hover:text-ink text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-1.5 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {creating ? "Creating..." : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
