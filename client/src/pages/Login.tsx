import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { motion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRedirect = (user: any) => {
    if (user.role !== "CUSTOMER") {
      throw new Error("Only customer accounts can access this page.");
    }

    const redirect =
      location.state?.from ||
      sessionStorage.getItem("zentrocart-redirect") ||
      "/";

    localStorage.setItem("user", JSON.stringify(user));

    window.dispatchEvent(new Event("auth-changed"));
    sessionStorage.removeItem("zentrocart-redirect");

    navigate(redirect, { replace: true });
  };

  const handleLogin = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      if (data.user.role !== "CUSTOMER") {
        throw new Error("Only customer accounts can access this page.");
      }

      localStorage.setItem("token", data.token);
      handleRedirect(data.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (credential: string) => {
    setError("");

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Google login failed.");
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid Google login response.");
      }

      localStorage.setItem("token", data.token);
      handleRedirect(data.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-cream px-4 py-12 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border border-beige bg-white shadow-[0_20px_70px_rgba(31,37,89,0.10)] md:grid-cols-2">

        {/* Left Brand Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-deep p-10 text-white md:flex lg:p-14">

          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lilac/20 blur-2xl" />

          <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-blush/15 blur-2xl" />

          <Link
            to="/"
            className="relative font-serif text-3xl font-bold tracking-wide"
          >
            ZOVEN<span className="text-blush">.</span>
          </Link>

          <div className="relative">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-blush">
              Welcome Back
            </p>

            <h1 className="font-serif text-4xl leading-tight lg:text-5xl">
              Your favourite finds are waiting.
            </h1>

            <p className="mt-5 max-w-sm text-sm leading-7 text-white/75">
              Sign in to explore your wishlist, manage your orders
              and enjoy a thoughtful shopping experience.
            </p>

            <div className="mt-8 h-1 w-16 rounded-full bg-rose" />
          </div>

          <p className="relative text-xs text-white/50">
            Thoughtfully chosen. Beautifully delivered.
          </p>
        </div>

        {/* Login Form */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="p-6 sm:p-10 lg:p-14"
        >
          <Link
            to="/"
            className="font-serif text-2xl font-bold tracking-wide text-deep md:hidden"
          >
            ZOVEN<span className="text-rose">.</span>
          </Link>

          <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-rose md:mt-0">
            Your account
          </p>

          <h2 className="mt-3 font-serif text-3xl font-bold text-ink">
            Welcome Back
          </h2>

          <p className="mt-2 text-sm leading-6 text-ink/60">
            Sign in with your email and password to continue shopping.
          </p>

          {/* Error Message */}
          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-8 space-y-5">

            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Email Address
              </label>

              <div className="flex items-center rounded-xl border border-beige bg-cream px-4 transition focus-within:border-rose focus-within:ring-2 focus-within:ring-blush/50">
                <Mail size={18} className="text-lilac" />

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-ink outline-none placeholder:text-ink/40"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-ink">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-beige bg-cream px-4 transition focus-within:border-rose focus-within:ring-2 focus-within:ring-blush/50">
                <Lock size={18} className="text-lilac" />

                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-ink outline-none placeholder:text-ink/40"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-ink/50 transition hover:text-rose"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-center gap-2 rounded-full bg-rose py-4 text-sm font-bold text-white shadow-md shadow-rose/15 transition duration-300 hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Login"}

              {!loading && (
                <ArrowRight
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-beige" />

            <span className="text-xs font-medium tracking-wider text-ink/45">
              OR CONTINUE WITH
            </span>

            <div className="h-px flex-1 bg-beige" />
          </div>

          {/* Google Login */}
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={(credentialResponse) => {
                if (credentialResponse.credential) {
                  handleGoogleLogin(credentialResponse.credential);
                } else {
                  setError("Google authentication failed.");
                }
              }}
              onError={() => {
                setError("Google sign-in was unsuccessful.");
              }}
              theme="outline"
              shape="pill"
              size="large"
              text="continue_with"
              width="320"
            />
          </div>

          {/* Signup Link */}
          <p className="mt-7 text-center text-sm text-ink/60">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-bold text-rose transition hover:text-deep hover:underline"
            >
              Create Account
            </Link>
          </p>

          {/* Script Accent */}
          <p className="mt-8 text-center font-script text-2xl text-lilac">
            A little joy in every choice.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
