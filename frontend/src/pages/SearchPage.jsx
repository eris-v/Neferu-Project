import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  getCommunities,
  searchCommunities,
  searchUsers,
} from "../services/api";
import UserAvatar from "../components/UserAvatar";

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [input, setInput] = useState(initialQuery);
  const [communities, setCommunities] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setInput(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    const trimmed = initialQuery.trim();

    if (!trimmed) {
      getCommunities()
        .then((res) => {
          if (cancelled) return;
          setCommunities(res.data.communities || []);
          setUsers([]);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      Promise.all([searchCommunities(trimmed), searchUsers(trimmed)])
        .then(([commRes, userRes]) => {
          if (cancelled) return;
          setCommunities(commRes.data.communities || []);
          setUsers(userRes.data.users || []);
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search communities or people..."
          className="flex-1 px-4 py-2 rounded-full bg-surface border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis transition"
        />
        <button
          type="submit"
          className="px-5 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-sm font-medium cursor-pointer transition"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-muted">Searching...</div>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-xs uppercase tracking-[0.18em] text-gold-deep font-semibold">
              {initialQuery.trim() ? "Communities" : "All Communities"}
            </h2>
            {communities.length === 0 ? (
              <p className="text-sm text-muted">No communities found.</p>
            ) : (
              <div className="space-y-2.5">
                {communities.map((c) => (
                  <Link
                    key={c.id}
                    to={`/r/${c.name}`}
                    className="block p-4 rounded-xl neferu-card hover:border-border-strong transition group"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-gold-soft border border-gold/35 flex items-center justify-center font-display font-bold text-xs text-gold-deep shrink-0">
                          {c.name?.[0]?.toUpperCase() || "C"}
                        </span>
                        <span className="font-display font-semibold text-ink group-hover:text-lapis transition truncate">
                          r/{c.name}
                        </span>
                      </div>
                      <span className="text-xs text-muted shrink-0">
                        {c.memberCount ?? 0}{" "}
                        {c.memberCount === 1 ? "member" : "members"}
                      </span>
                    </div>
                    {c.description && (
                      <p className="text-xs text-stone mt-2 pl-10">
                        {c.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {initialQuery.trim() && (
            <section className="space-y-3">
              <h2 className="font-display text-xs uppercase tracking-[0.18em] text-gold-deep font-semibold">
                People
              </h2>
              {users.length === 0 ? (
                <p className="text-sm text-muted">No users found.</p>
              ) : (
                <div className="space-y-2.5">
                  {users.map((u) => (
                    <Link
                      key={u.id}
                      to={`/u/${u.username}`}
                      className="flex items-center gap-3 p-4 rounded-xl neferu-card hover:border-border-strong transition"
                    >
                      <UserAvatar
                        src={u.avatar}
                        username={u.username}
                        size="md"
                      />
                      <div>
                        <div className="font-semibold text-ink text-sm">
                          u/{u.username}
                        </div>
                        {u.bio && (
                          <p className="text-xs text-muted line-clamp-1">
                            {u.bio}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
