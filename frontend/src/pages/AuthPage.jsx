import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";

export function AuthPage({ mode = "login" }) {
  const { login, verifyTwoFactor, register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [challengeToken, setChallengeToken] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [challengeNote, setChallengeNote] = useState("");
  const [devCode, setDevCode] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (mode === "register") {
        await register({ username, email, password });
        navigate("/");
      } else {
        const result = await login({ email, password });
        if (result?.requiresTwoFactor) {
          setChallengeToken(result.challengeToken);
          setChallengeNote(
            result.message || "Enter the 6-digit code sent to your email."
          );
          setDevCode(result.devCode || "");
        } else {
          navigate("/");
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await verifyTwoFactor({ challengeToken, code: otpCode.trim() });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-papyrus flex items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md neferu-card rounded-2xl overflow-hidden shadow-lg">
        <div className="h-1.5 w-full neferu-frieze" />

        <div className="p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <Link to="/" className="mb-3">
              <img
                src="/neferu-logo.png"
                alt="Neferu"
                className="h-24 w-auto object-contain"
              />
            </Link>
            <h1 className="font-display text-xl font-bold text-ink">
              {challengeToken
                ? "Two-Factor Verification"
                : mode === "login"
                ? "Welcome Back"
                : "Create Your Account"}
            </h1>
            <p className="text-xs text-muted mt-1">
              {challengeToken
                ? challengeNote
                : "Join communities, share posts, and chat on Neferu."}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {challengeToken ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {devCode && (
                <div className="p-3 rounded-lg bg-gold-soft border border-gold/40 text-xs text-ink text-center">
                  <strong>Dev mode (email not configured):</strong> Code{" "}
                  <code className="font-mono font-bold text-lapis text-sm">
                    {devCode}
                  </code>
                </div>
              )}

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit verification code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-lg bg-papyrus border border-border text-center text-base tracking-[0.3em] text-ink placeholder-muted placeholder:tracking-normal focus:outline-none focus:border-lapis focus:bg-surface transition"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-full bg-lapis hover:bg-lapis-dark text-white font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Verifying..." : "Verify & Sign in"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setChallengeToken("");
                  setOtpCode("");
                  setDevCode("");
                  setError("");
                }}
                className="w-full py-2 text-xs text-muted hover:text-ink cursor-pointer"
              >
                ← Back to sign in
              </button>
            </form>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "register" && (
                  <input
                    type="text"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
                  />
                )}
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-papyrus border border-border text-sm text-ink placeholder-muted focus:outline-none focus:border-lapis focus:bg-surface transition"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-lapis hover:bg-lapis-dark text-white font-semibold text-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? "Please wait..."
                    : mode === "login"
                    ? "Sign in"
                    : "Create Account"}
                </button>
              </form>

              <p className="text-xs text-muted text-center mt-5">
                {mode === "login" ? (
                  <>
                    New to Neferu?{" "}
                    <Link
                      to="/register"
                      className="text-lapis font-medium hover:underline"
                    >
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link
                      to="/login"
                      className="text-lapis font-medium hover:underline"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
