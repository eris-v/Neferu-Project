import { useEffect, useState } from "react";
import {
  beginTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
} from "../services/api";

export default function TwoFactorSettings({ enabled = false, onStatusChange }) {
  const [phase, setPhase] = useState(enabled ? "enabled" : "idle");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [devCode, setDevCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPhase((prev) => {
      if (enabled) return "enabled";
      return prev === "pending" ? "pending" : "idle";
    });
  }, [enabled]);

  async function handleStartSetup() {
    setError("");
    setMessage("");
    setDevCode("");
    setLoading(true);
    try {
      const res = await beginTwoFactorSetup();
      setPhase("pending");
      setMessage(res.message || "Verification code sent to your email.");
      if (res.data?.devCode) {
        setDevCode(res.data.devCode);
      }
    } catch (err) {
      setError(err.message || "Failed to send setup code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmSetup(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await confirmTwoFactorSetup(code.trim());
      setCode("");
      setDevCode("");
      setPhase("enabled");
      setMessage("Two-factor authentication is now enabled.");
      onStatusChange?.(true);
    } catch (err) {
      setError(err.message || "Invalid verification code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDisable(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await disableTwoFactor(password);
      setPassword("");
      setPhase("idle");
      setMessage("Two-factor authentication disabled.");
      onStatusChange?.(false);
    } catch (err) {
      setError(err.message || "Could not disable 2FA.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="neferu-card rounded-xl p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <span className="font-display text-[11px] uppercase tracking-[0.18em] text-gold-deep font-semibold">
            Account Security
          </span>
          <h2 className="font-display text-lg font-semibold text-ink">
            Two-Factor Authentication (2FA)
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Require a 6-digit verification code sent to your email when signing
            in.
          </p>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-medium border ${
            phase === "enabled"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-cream text-stone border-border"
          }`}
        >
          {phase === "enabled" ? "Enabled" : "Disabled"}
        </span>
      </div>

      {phase === "idle" && (
        <div>
          <button
            type="button"
            disabled={loading}
            onClick={handleStartSetup}
            className="px-4 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
          >
            {loading ? "Sending code..." : "Enable Email 2FA"}
          </button>
        </div>
      )}

      {phase === "pending" && (
        <form onSubmit={handleConfirmSetup} className="space-y-3">
          {devCode && (
            <div className="p-3 rounded-lg bg-gold-soft border border-gold/40 text-xs text-ink">
              <strong>Dev mode (email not configured):</strong> Your 6-digit
              code is{" "}
              <code className="font-mono font-bold text-lapis text-sm">
                {devCode}
              </code>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter 6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              className="w-48 px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink tracking-widest focus:outline-none focus:border-lapis focus:bg-surface"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-full bg-lapis hover:bg-lapis-dark text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
            >
              {loading ? "Verifying..." : "Confirm & Enable"}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleStartSetup}
              className="px-3.5 py-2 rounded-full border border-border text-xs text-stone hover:text-ink cursor-pointer"
            >
              Resend code
            </button>
          </div>
        </form>
      )}

      {phase === "enabled" && (
        <form
          onSubmit={handleDisable}
          className="flex flex-wrap items-center gap-2.5"
        >
          <input
            type="password"
            placeholder="Current password to disable 2FA"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-64 px-3.5 py-2 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-50 transition"
          >
            {loading ? "Disabling..." : "Disable 2FA"}
          </button>
        </form>
      )}

      {message && (
        <p
          role="status"
          className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
        >
          {error}
        </p>
      )}
    </section>
  );
}
