import React, { useState } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface ForgotPasswordViewProps {
  onNavigate: (route: "login" | "signup" | "forgot-password") => void;
  theme?: "light" | "dark";
}

export default function ForgotPasswordView({ onNavigate, theme = "dark" }: ForgotPasswordViewProps) {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resetTokenReceived, setResetTokenReceived] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordResetComplete, setPasswordResetComplete] = useState(false);

  const isValidEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSendResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No account found with this email address.");
      }

      setSuccessMessage(data.message || `Password reset instructions sent to ${email.trim()}.`);
      if (data.resetToken) {
        setResetTokenReceived(data.resetToken);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Unable to send reset instructions.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("New password must be at least 6 characters long.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update password.");
      }

      setPasswordResetComplete(true);
      setSuccessMessage(data.message || "Password updated successfully.");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to reset password.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-4 py-10 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
      id="omni-forgot-password-page"
    >
      <div className="w-full max-w-[420px] flex flex-col items-center">
        {/* Brand Emblem & Wordmark */}
        <div className="flex flex-col items-center text-center mb-8 gap-3">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <OmniSpiralLogo size={46} animated={true} theme={theme} />
          </div>
          <div className="flex flex-col items-center gap-1">
            <h1 className="font-display font-bold text-4xl sm:text-5xl tracking-tight text-light-on-surface dark:text-dark-on-surface">
              OMNI
            </h1>
            <p className="text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Search. Ask. Create.
            </p>
          </div>
        </div>

        {/* Reset Card */}
        <div
          className="w-full rounded-lg p-6 sm:p-7 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          id="forgot-password-card"
        >
          <div className="text-center mb-5">
            <h2 className="text-xl font-bold font-display text-light-on-surface dark:text-dark-on-surface tracking-tight">
              Reset Password
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Enter your registered email address to recover your account.
            </p>
          </div>

          {errorMessage && (
            <div
              className="mb-4 p-3 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-error dark:border-dark-error text-light-error dark:text-dark-error text-xs flex items-start gap-2"
              id="forgot-password-error-alert"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div
              className="mb-4 p-3 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-success/50 text-light-on-surface dark:text-dark-on-surface text-xs flex items-start gap-2"
              id="forgot-password-success-alert"
              role="status"
            >
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
            </div>
          )}

          {passwordResetComplete ? (
            <div className="text-center py-2 space-y-4">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                You can now return to the sign-in screen and log in with your new password.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("login")}
                className="w-full py-2.5 px-4 min-h-11 rounded-full font-semibold text-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : resetTokenReceived ? (
            <form onSubmit={handleSetNewPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-new-password"
                  className="block text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5"
                >
                  New Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3.5 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                  <input
                    id="reset-new-password"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 characters)"
                    className="w-full pl-10 pr-10 py-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 outline-none transition-colors"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="w-full py-2.5 px-4 min-h-11 rounded-full font-semibold text-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isUpdatingPassword ? (
                  <span>Updating password...</span>
                ) : (
                  <>
                    <span>Set New Password</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSendResetLink} className="space-y-4" id="form-forgot-password">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5"
                >
                  Email
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3.5 w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none" />
                  <input
                    id="forgot-email"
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

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 min-h-11 rounded-full font-semibold text-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
                id="btn-send-reset-link"
              >
                {isLoading ? (
                  <span>Sending reset link...</span>
                ) : (
                  <>
                    <span>Send Reset Link</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="mt-6 text-center text-xs">
            <button
              type="button"
              onClick={() => onNavigate("login")}
              className="inline-flex items-center gap-1.5 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:underline transition-colors cursor-pointer"
              id="link-back-to-login"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Sign In</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
