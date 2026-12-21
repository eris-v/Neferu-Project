import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000/api" : window.location.origin + "/api");
const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

export function resolveAvatarUrl(src) {
  if (!src || typeof src !== "string") return "";
  const trimmed = src.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

const SIZE_CLASSES = {
  xs: "w-5 h-5 text-[10px]",
  sm: "w-7 h-7 text-xs",
  md: "w-9 h-9 text-sm",
  lg: "w-16 h-16 text-2xl",
};

export default function UserAvatar({
  src,
  username = "",
  size = "sm",
  className = "",
}) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveAvatarUrl(src);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  const initial = (username || "U").trim()[0]?.toUpperCase() || "U";
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.sm;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-gold-soft border border-gold/40 text-gold-deep font-display font-bold overflow-hidden shrink-0 select-none ${sizeClass} ${className}`}
    >
      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          alt={username ? `${username} avatar` : "User avatar"}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
