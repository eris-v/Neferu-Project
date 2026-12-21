import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getCommunityByName,
  joinCommunity,
  leaveCommunity,
} from "../services/api";
import HomeFeedPage from "./HomeFeedPage";

export function CommunityHeader({
  community,
  isJoined,
  isMod,
  isLoggedIn,
  onToggleJoin,
  toggling,
}) {
  return (
    <div className="neferu-card rounded-xl overflow-hidden mb-6">
      <div className="h-1.5 w-full neferu-frieze" />

      <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-full bg-gold-soft border border-gold/40 flex items-center justify-center shrink-0 font-display font-bold text-lg text-gold-deep">
            {community.name?.[0]?.toUpperCase() || "C"}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-bold text-ink">
                r/{community.name}
              </h1>
              {isMod && (
                <span className="px-2.5 py-0.5 text-xs rounded-full bg-gold-soft text-gold-deep border border-gold/40 font-medium">
                  Moderator
                </span>
              )}
            </div>
            {community.description && (
              <p className="text-sm text-stone mt-1">{community.description}</p>
            )}
            <p className="text-xs text-muted mt-1.5">
              {community.memberCount ?? 0}{" "}
              {community.memberCount === 1 ? "member" : "members"}
            </p>
          </div>
        </div>

        {isLoggedIn && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleJoin}
              disabled={toggling}
              className={`px-5 py-1.5 rounded-full text-sm font-medium transition cursor-pointer disabled:opacity-50 ${
                isJoined
                  ? "border border-border-strong text-ink hover:bg-cream"
                  : "bg-lapis hover:bg-lapis-dark text-white"
              }`}
            >
              {toggling ? "..." : isJoined ? "Joined" : "Join"}
            </button>
            <Link
              to={`/submit?community=${community.id}`}
              className="px-4 py-1.5 rounded-full bg-gold-soft hover:bg-gold/20 border border-gold/40 text-gold-deep text-sm font-medium transition"
            >
              + Post
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommunityPage() {
  const { communityName } = useParams();
  const { user, isLoggedIn } = useAuth();

  const [community, setCommunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    getCommunityByName(communityName)
      .then((res) => {
        if (!cancelled) setCommunity(res.data.community);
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
  }, [communityName, isLoggedIn]);

  const handleToggleJoin = async () => {
    if (!community) return;
    setToggling(true);
    setError("");
    try {
      const res = community.isJoined
        ? await leaveCommunity(community.id)
        : await joinCommunity(community.id);
      setCommunity(res.data.community);
    } catch (err) {
      setError(err.message);
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-muted">
        Loading community...
      </div>
    );
  }

  if (!community) {
    return (
      <div className="p-8 text-center rounded-xl neferu-card text-sm text-red-700">
        {error || "Community not found."}
      </div>
    );
  }

  const isMod = Boolean(user && String(user.id) === String(community.creator));

  return (
    <div>
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}
      <CommunityHeader
        community={community}
        isJoined={Boolean(community.isJoined)}
        isMod={isMod}
        isLoggedIn={isLoggedIn}
        onToggleJoin={handleToggleJoin}
        toggling={toggling}
      />
      <HomeFeedPage communityId={community.id} />
    </div>
  );
}
