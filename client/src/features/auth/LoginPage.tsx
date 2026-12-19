import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { UtensilsCrossed, ArrowRight, AlertCircle } from "lucide-react";
import { api } from "../../lib/api";
import { setCredentials, type UserRole } from "../../store/authSlice";

const ROLE_REDIRECT: Record<UserRole, string> = {
  user: "/dashboard",
  provider: "/provider",
  admin: "/admin",
};

export function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/auth/login", { email, password });
      dispatch(
        setCredentials({
          user: res.data.user,
          accessToken: res.data.accessToken,
        }),
      );
      navigate(ROLE_REDIRECT[res.data.user.role as UserRole]);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to log in. Check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full mx-auto"
      >
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center text-white shadow-sm">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight">
            GharKa<span className="text-brand">Tiffin</span>
          </span>
        </Link>

        <div className="bg-surface border border-border-warm rounded-2xl p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-ink mb-1">Welcome back</h1>
          <p className="text-sm text-stone mb-6">
            Sign in to manage your daily tiffin subscriptions or kitchen queue.
          </p>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-brand-soft border border-brand/20 text-brand-dark text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@gharkatiffin.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* One-Click Seed Account Switcher for Testing */}
          <div className="mt-6 pt-5 border-t border-border-warm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone mb-2.5">
              Demo Accounts (Click to Autofill)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickFill("aarav@gharkatiffin.in", "User@123")}
                className="text-xs py-1.5 px-2 rounded-lg border border-border-warm hover:bg-canvas text-ink font-medium transition cursor-pointer"
              >
                Subscriber
              </button>
              <button
                type="button"
                onClick={() =>
                  quickFill("annapurna@gharkatiffin.in", "Chef@123")
                }
                className="text-xs py-1.5 px-2 rounded-lg border border-border-warm hover:bg-canvas text-ink font-medium transition cursor-pointer"
              >
                Home Chef
              </button>
              <button
                type="button"
                onClick={() => quickFill("admin@gharkatiffin.in", "Admin@123")}
                className="text-xs py-1.5 px-2 rounded-lg border border-border-warm hover:bg-canvas text-ink font-medium transition cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-sm text-stone mt-6">
          New to GharKaTiffin?{" "}
          <Link
            to="/register"
            className="font-semibold text-brand hover:text-brand-dark"
          >
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
