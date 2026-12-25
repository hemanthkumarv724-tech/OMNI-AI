import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Compass } from "lucide-react";
import { UserProfile } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface LoginViewProps {
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onGuestAccess: () => void;
  onNavigate: (route: "login" | "signup" | "forgot-password") => void;
  theme?: "light" | "dark";
}

export default function LoginView({ onAuthSuccess, onGuestAccess, onNavigate, theme = "dark" }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Incorrect email or password.");
      }

      onAuthSuccess(data.token, data.user);
    } catch (err: any) {
      setErrorMessage(err.message || "Incorrect email or password.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setGoogleLoading(true);

    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Google authentication requires environment configuration.");
      }

      onAuthSuccess(data.token, data.user);
    } catch (err: any) {
      setErrorMessage(err.message || "Google authentication failed. Please sign in with email and password.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-4 py-10 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
      id="omni-login-page"
    >
      <div className="w-full max-w-[420px] flex flex-col items-center">
        {/* Brand Emblem & Wordmark */}
        <div className="flex flex-col items-center text-center mb-8 gap-3">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <OmniSpiralLogo size={46} animated={true} theme={theme} />
          </div>

          <div className="flex flex-col items-center gap-1">
            <h1
              className="font-display font-bold text-4xl sm:text-5xl tracking-tight text-light-on-surface dark:text-dark-on-surface"
              id="login-brand-title"
            >
              OMNI
            </h1>
            <p className="text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Search. Ask. Create.
            </p>
          </div>
        </div>

        {/* Minimal Login Card */}
        <div
          className="w-full rounded-lg p-6 sm:p-7 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          id="login-card"
        >
          {errorMessage && (
            <div
              className="mb-4 p-3 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-error dark:border-dark-error text-light-error dark:text-dark-error text-xs flex items-start gap-2"
              id="login-error-alert"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">
                {errorMessage}
              </div>
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-4" id="form-login">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5"
              >
                Email
              </label>
              <div className="relative flex items-center">
                <Mail className="absolute left-3.5 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 outline-none transition-colors"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate("forgot-password")}
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline transition-colors cursor-pointer"
                  id="link-forgot-password"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative flex items-center">
                <Lock className="absolute left-3.5 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 outline-none transition-colors"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  id="btn-toggle-password"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-full font-semibold text-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
              id="btn-sign-in"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant w-full" />
            <span className="bg-light-surface-container-low dark:bg-dark-surface-container-low px-3 text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
              or
            </span>
            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant w-full" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="w-full py-2.5 px-4 rounded-full font-medium text-sm text-light-on-surface dark:text-dark-on-surface bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            id="btn-google-signin"
          >
            {googleLoading ? (
              <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>

          <button
            type="button"
            onClick={onGuestAccess}
            className="w-full mt-2.5 py-2.5 px-4 rounded-full font-medium text-sm text-light-on-surface dark:text-dark-on-surface bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant transition-colors flex items-center justify-center gap-2 cursor-pointer"
            id="btn-continue-as-guest"
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>Continue as Guest</span>
          </button>

          <div className="mt-5 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => onNavigate("signup")}
              className="font-semibold text-light-on-surface dark:text-dark-on-surface hover:underline cursor-pointer"
              id="link-create-account"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
