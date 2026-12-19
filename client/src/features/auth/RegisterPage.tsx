import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { UtensilsCrossed, ChefHat, UserCheck, AlertCircle } from "lucide-react";
import { api } from "../../lib/api";
import { setCredentials } from "../../store/authSlice";
import { cn } from "../../lib/utils";

export function RegisterPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [role, setRole] = useState<"user" | "provider">("user");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.post("/auth/register", {
        name,
        email,
        phone,
        password,
        role,
      });
      dispatch(
        setCredentials({
          user: res.data.user,
          accessToken: res.data.accessToken,
        }),
      );
      navigate(role === "provider" ? "/provider" : "/dashboard");
    } catch (err: any) {
      const firstValidationMsg = err.response?.data?.errors?.[0]?.message;
      setError(
        firstValidationMsg ||
          err.response?.data?.message ||
          "Registration failed.",
      );
    } finally {
      setLoading(false);
    }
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
          <h1 className="text-2xl font-bold text-ink mb-1">
            Create your account
          </h1>
          <p className="text-sm text-stone mb-6">
            Join thousands enjoying fresh, hygienic homemade meals daily.
          </p>

          {/* Role Toggle */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setRole("user")}
              className={cn(
                "p-3 rounded-xl border text-left transition cursor-pointer",
                role === "user"
                  ? "border-brand bg-brand-soft/60 text-ink"
                  : "border-border-warm bg-canvas/40 text-stone hover:text-ink",
              )}
            >
              <UserCheck
                className={cn(
                  "w-4 h-4 mb-1.5",
                  role === "user" ? "text-brand" : "",
                )}
              />
              <div className="text-xs font-bold">I want Tiffins</div>
              <div className="text-[11px] text-stone">
                Student / Professional
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole("provider")}
              className={cn(
                "p-3 rounded-xl border text-left transition cursor-pointer",
                role === "provider"
                  ? "border-fresh bg-fresh-soft/60 text-ink"
                  : "border-border-warm bg-canvas/40 text-stone hover:text-ink",
              )}
            >
              <ChefHat
                className={cn(
                  "w-4 h-4 mb-1.5",
                  role === "provider" ? "text-fresh" : "",
                )}
              />
              <div className="text-xs font-bold">I am a Home Chef</div>
              <div className="text-[11px] text-stone">
                FSSAI Kitchen Partner
              </div>
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-brand-soft border border-brand/20 text-brand-dark text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riya Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="riya@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                  Mobile (10-digit)
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Password (Min 8 chars, 1 uppercase, 1 number)
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="SecurePass1"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-stone mt-6">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand hover:text-brand-dark"
          >
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
