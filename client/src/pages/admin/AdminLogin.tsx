
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";

const API_URL =
  import.meta.env.VITE_API_URL || "https://zoven-ecommerce-19a84851.easyhost.fun/api";

const AdminLogin = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/admin/login`, {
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
        throw new Error(data.message || "Admin login failed.");
      }

      if (!data.token || !data.user || data.user.role !== "ADMIN") {
        throw new Error("Invalid admin login response.");
      }

      localStorage.setItem("admin-token", data.token);
      localStorage.setItem("admin-user", JSON.stringify(data.user));

      window.dispatchEvent(new Event("admin-auth-changed"));

      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FFF9F6] px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md overflow-hidden rounded-[30px] border border-[#F7ECF2] bg-white shadow-[0_20px_70px_rgba(31,37,89,0.10)]"
      >
        <div className="h-2 bg-gradient-to-r from-[#C9B8F0] via-[#F7C6D9] to-[#D6458A]" />

        <div className="p-7 sm:p-10">
          <div className="mb-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1F2559] text-white shadow-lg shadow-[#1F2559]/15">
              <ShieldCheck size={30} />
            </div>

            <h1 className="mt-6 font-serif text-3xl font-bold text-[#1F2559]">
              Zoven<span className="text-[#D6458A]">.</span>
            </h1>

            <p className="mt-2 font-script text-3xl text-[#D6458A]">
              Administration Portal
            </p>

            <h2 className="mt-4 text-xl font-bold text-[#151A3D]">
              Admin Sign In
            </h2>

            <p className="mt-2 text-sm text-[#77758A]">
              Sign in to manage your store.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#151A3D]">
                Admin Email
              </label>

              <div className="flex items-center rounded-xl border border-[#E9DFEA] bg-[#FFF9F6] px-4 transition focus-within:border-[#D6458A] focus-within:ring-2 focus-within:ring-[#F7C6D9]/40">
                <Mail size={18} className="text-[#9B86CC]" />

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-[#151A3D] outline-none placeholder:text-[#A6A0AF]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#151A3D]">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-[#E9DFEA] bg-[#FFF9F6] px-4 transition focus-within:border-[#D6458A] focus-within:ring-2 focus-within:ring-[#F7C6D9]/40">
                <Lock size={18} className="text-[#9B86CC]" />

                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-[#151A3D] outline-none placeholder:text-[#A6A0AF]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#77758A] transition hover:text-[#D6458A]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D6458A] py-4 text-sm font-bold text-white shadow-lg shadow-[#D6458A]/20 transition hover:bg-[#BD3475] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Access Dashboard"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="mt-8 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#F0E5EE]" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#A6A0AF]">
              Secure Admin Access
            </span>
            <div className="h-px flex-1 bg-[#F0E5EE]" />
          </div>

          <p className="mt-5 text-center text-xs text-[#9993A5]">
            Authorized administrators only.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
