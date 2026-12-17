
import { useState } from "react";
import type { FormEvent } from "react";
import {
  Eye,
  EyeOff,
  Clock3,
  ArrowRight,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../services/api";

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-border bg-surface-secondary px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20";

  const labelClass =
    "mb-2 block text-sm font-semibold text-foreground";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await register(displayName, email, password);
      navigate("/", { replace: true });
    } catch (error) {
      setError(
        getApiErrorMessage(
          error,
          "Unable to create your account. Please try again."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground transition-colors duration-200">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-surface shadow-xl md:grid-cols-2">

        {/* TimeKeeper Brand Section */}
        <div className="hidden flex-col items-center justify-center bg-surface-secondary p-12 text-center md:flex">
          <div className="flex h-28 w-28 items-center justify-center rounded-[2rem] bg-brand text-white shadow-lg shadow-brand/20">
            <Clock3 size={64} strokeWidth={1.7} />
          </div>

          <h1 className="mt-8 font-heading text-4xl font-extrabold tracking-tight text-foreground">
            TimeKeeper
          </h1>

          <div className="mt-4 h-1 w-16 rounded-full bg-brand" />

          <p className="mt-6 max-w-sm text-base leading-8 text-muted">
            Take control of your time. Stay focused. Make every moment count.
          </p>

          <div className="mt-10 rounded-2xl border border-border bg-surface px-6 py-4">
            <p className="text-sm font-semibold text-brand">
              Plan smarter. Focus better. Achieve more.
            </p>
          </div>
        </div>

        {/* Registration Form */}
        <div className="flex flex-col justify-center p-7 sm:p-12">

          <Link to="/login" className="mb-8 flex w-fit items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white">
              <Clock3 size={25} strokeWidth={2.2} />
            </div>

            <span className="font-heading text-xl font-extrabold text-foreground">
              TimeKeeper
            </span>
          </Link>

          <h2 className="font-heading text-3xl font-extrabold text-foreground">
            Create account
          </h2>

          <p className="mt-2 text-sm text-muted">
            Join TimeKeeper and organize your time.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">

            <div>
              <label className={labelClass}>
                Full name
              </label>

              <input
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
                minLength={2}
                maxLength={50}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Email address
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted transition hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Confirm password
              </label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Enter your password again"
                autoComplete="new-password"
                required
                className={inputClass}
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3.5 font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                "Creating account..."
              ) : (
                <>
                  Create account
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-brand transition hover:text-brand-dark hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
