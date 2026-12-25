import React, { useState } from "react";
import { X, Mail, Lock, User, LogIn, AlertCircle, CheckCircle2 } from "lucide-react";
import { UserProfile } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (token: string, user: UserProfile) => void;
  theme: "light" | "dark";
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess, theme }: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetMessage(null);
    setLoading(true);

    try {
      if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "No account found with this email address.");
        }
        setResetMessage(data.message || "Password reset instructions sent.");
        return;
      }

      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const body = mode === "signup" ? { name, email, password } : { email, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to authenticate.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Google authentication requires configuration.");
      }
      onAuthSuccess(data.token, data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || "Google sign-in unavailable. Please use email and password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      id="auth-modal-overlay"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-xl shadow-2xl border bg-light-surface dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface p-7"
        id="auth-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 p-2 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
          id="btn-close-auth"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center shrink-0">
            <OmniSpiralLogo size={20} animated={false} theme={theme} />
          </div>
          <h2 className="text-xl font-bold font-display text-light-on-surface dark:text-dark-on-surface">
            {mode === "signup"
              ? "Create Account"
              : mode === "forgot"
              ? "Reset Password"
              : "Sign In to OMNI"}
          </h2>
        </div>

        {error && (
          <div
            className="p-3 mb-4 text-xs font-medium text-light-error dark:text-dark-error rounded-md bg-light-error/5 dark:bg-dark-error/10 border border-light-error/40 dark:border-dark-error/40 flex items-start gap-2"
            id="auth-error"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {resetMessage ? (
          <div className="text-center py-6 space-y-3">
            <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
            <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              Reset Instructions Sent
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {resetMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setResetMessage(null);
              }}
              className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface underline mt-2 cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block mb-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-md text-sm outline-none border bg-light-surface-container-low dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary transition-colors"
                    id="input-signup-name"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block mb-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md text-sm outline-none border bg-light-surface-container-low dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary transition-colors"
                  id="input-auth-email"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setMode("forgot");
                      }}
                      className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-md text-sm outline-none border bg-light-surface-container-low dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary transition-colors"
                    id="input-auth-password"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 min-h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              id="btn-auth-submit"
            >
              {loading ? (
                <span>Please wait...</span>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>
                    {mode === "signup"
                      ? "Sign Up"
                      : mode === "forgot"
                      ? "Send Reset Link"
                      : "Sign In"}
                  </span>
                </>
              )}
            </button>
          </form>
        )}

        <div className="relative my-5 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-light-outline-variant dark:border-dark-outline-variant" />
          </div>
          <span className="relative px-3 text-xs bg-light-surface dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Or continue with
          </span>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-2.5 px-4 min-h-10 rounded-full text-xs font-semibold transition-colors flex items-center justify-center gap-2 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface cursor-pointer disabled:opacity-50"
          id="btn-google-signin"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.9h6.6c-.28 1.5-.125 2.76-1.12 3.42v2.84h1.8c4.1-3.78 6.465-9.36 6.465-15.6-.005 0-.005-.5.005-.5z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-1.8-2.84c-1.1.74-2.52 1.18-4.17 1.18-3.21 0-5.93-2.17-6.9-5.1H1.54v2.98C3.52 20.24 7.46 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.1 14.33c-.25-.74-.39-1.53-.39-2.33s.14-1.59.39-2.33V6.69H1.54C.56 8.64 0 10.28 0 12s.56 3.36 1.54 5.31l3.56-2.98z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.96 1.19 15.24 0 12 0 7.46 0 3.52 3.76 1.54 7.71l3.56 2.98c.97-2.93 3.69-5.1 6.9-5.1s-.005.16-.005-.84z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <button
          onClick={onClose}
          type="button"
          className="w-full mt-2 py-2 px-4 rounded-full text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer text-center"
          id="btn-continue-guest"
        >
          Continue as Guest
        </button>

        <p className="mt-5 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("signin");
                }}
                className="font-semibold text-light-on-surface dark:text-dark-on-surface hover:underline cursor-pointer"
                id="btn-toggle-to-signin"
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              New to OMNI?{" "}
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMode("signup");
                }}
                className="font-semibold text-light-on-surface dark:text-dark-on-surface hover:underline cursor-pointer"
                id="btn-toggle-to-signup"
              >
                Create Account
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
