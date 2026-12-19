import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
} from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  UtensilsCrossed,
  LogOut,
  MapPin,
  Plus,
  Trash2,
  Wallet,
  CalendarCheck,
} from "lucide-react";
import type { RootState } from "./store";
import {
  setCredentials,
  clearCredentials,
  updateAddresses,
} from "./store/authSlice";
import { api } from "./lib/api";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { KitchenDiscoveryPage } from "./features/kitchens/KitchenDiscoveryPage";
import { KitchenDetailPage } from "./features/kitchens/KitchenDetailPage";
import { ProviderDashboardPage } from "./features/providers/ProviderDashboardPage";
import { AdminDashboardPage } from "./features/admin/AdminDashboardPage";
import { LiveDeliveryCard } from "./features/subscriptions/LiveDeliveryCard";

type AddressLabel = "Home" | "Office" | "PG/Hostel" | "Other";

interface SubscriptionItem {
  _id: string;
  status: string;
  mealsRemaining: number;
  startDate: string;
  endDate: string;
  planSnapshot: {
    title: string;
  };
  kitchenId?: {
    kitchenName: string;
  };
  slotAddresses?: {
    lunch?: { label: string; pinCode: string };
    dinner?: { label: string; pinCode: string };
  };
}

function Navbar() {
  const { user } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await api.post("/auth/logout").catch(() => {});
    dispatch(clearCredentials());
    navigate("/login");
  };

  const dashboardPath =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "provider"
        ? "/provider"
        : "/dashboard";

  return (
    <header className="border-b border-border-warm bg-surface/90 backdrop-blur-md sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand flex items-center justify-center text-white shadow-sm">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight">
            GharKa<span className="text-brand">Tiffin</span>
          </span>
        </Link>

        <nav className="flex items-center gap-4">
          <Link
            to="/"
            className="hidden sm:inline-block text-sm font-semibold text-stone hover:text-ink transition"
          >
            Browse Kitchens
          </Link>

          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="text-sm font-semibold text-ink hover:text-brand transition"
              >
                {user.role === "admin"
                  ? "Admin Console"
                  : user.role === "provider"
                    ? "Chef Kitchen"
                    : "My Dashboard"}
              </Link>
              <span className="hidden sm:inline-block text-xs px-2.5 py-1 rounded-full bg-brand-soft text-brand-dark font-semibold capitalize">
                {user.role}
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-border-warm hover:bg-canvas text-stone hover:text-ink transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-semibold text-stone hover:text-ink"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-sm font-semibold px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white transition"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function SubscriberDashboard() {
  const { user } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: "Office" as AddressLabel,
    recipientName: user?.name || "",
    phone: user?.phone || "",
    line1: "",
    landmark: "",
    city: "Surat",
    pinCode: "",
    isDefault: false,
  });

  const { data: subsData } = useQuery<{ subscriptions: SubscriptionItem[] }>({
    queryKey: ["my-subscriptions"],
    queryFn: async () => (await api.get("/subscriptions/my-plans")).data,
  });

  const handleQuickPauseTomorrow = async (subId: string) => {
    const tmrw = new Date();
    tmrw.setDate(tmrw.getDate() + 1);
    const dateStr = tmrw.toISOString().slice(0, 10);
    try {
      const res = await api.patch(`/subscriptions/${subId}/pause`, {
        mode: "pause_range",
        startDate: dateStr,
        endDate: dateStr,
      });
      alert(res.data.message);
      queryClient.invalidateQueries({ queryKey: ["my-subscriptions"] });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Could not pause subscription.";
      alert(message);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post("/auth/addresses", form);
    dispatch(updateAddresses(res.data.addresses));
    setShowForm(false);
    setForm({ ...form, line1: "", landmark: "", pinCode: "" });
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await api.delete(`/auth/addresses/${id}`);
    dispatch(updateAddresses(res.data.addresses));
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-ink">Namaste, {user?.name}</h1>
          <p className="text-sm text-stone">
            Track live tiffins, manage subscriptions, and update delivery
            addresses.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-fresh-soft border border-fresh/20 text-fresh">
          <Wallet className="w-4 h-4" />
          <span className="text-xs font-semibold uppercase">
            Wallet Credits:
          </span>
          <span className="font-mono font-bold text-sm">
            ₹{user?.walletBalance ?? 0}
          </span>
        </div>
      </div>

      {/* Live Delivery Tracker (Socket.IO real-time updates) */}
      <LiveDeliveryCard />

      {/* Active Meal Subscriptions */}
      <div className="bg-surface border border-border-warm rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-fresh" />
            My Tiffin Subscriptions ({subsData?.subscriptions?.length ?? 0})
          </h2>
          <Link
            to="/"
            className="text-xs font-semibold text-brand hover:text-brand-dark"
          >
            + Browse More Plans
          </Link>
        </div>

        {!subsData?.subscriptions?.length ? (
          <div className="p-6 rounded-xl bg-canvas border border-border-warm text-center">
            <p className="text-sm font-semibold text-ink">
              No active subscriptions yet
            </p>
            <p className="text-xs text-stone mt-1 mb-3">
              Explore verified home kitchens and book a 1-day trial or monthly
              plan.
            </p>
            <Link
              to="/"
              className="inline-block px-4 py-2 rounded-xl bg-brand text-white text-xs font-semibold"
            >
              Explore Home Kitchens
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subsData.subscriptions.map((sub) => (
              <div
                key={sub._id}
                className="p-5 rounded-xl border border-border-warm bg-canvas/50 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-fresh-soft text-fresh">
                    {sub.status}
                  </span>
                  <span className="font-mono text-xs font-semibold text-stone">
                    {sub.mealsRemaining} meals left
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-ink text-base">
                    {sub.planSnapshot.title}
                  </h3>
                  <p className="text-xs text-brand font-semibold">
                    {sub.kitchenId?.kitchenName}
                  </p>
                </div>

                <div className="text-xs text-stone space-y-1 pt-2 border-t border-border-warm">
                  <div>
                    <strong>Dates:</strong>{" "}
                    <span className="font-mono">
                      {new Date(sub.startDate).toLocaleDateString("en-IN")} →{" "}
                      {new Date(sub.endDate).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                  {sub.slotAddresses?.lunch && (
                    <div>
                      <strong>Lunch:</strong> [{sub.slotAddresses.lunch.label}]{" "}
                      {sub.slotAddresses.lunch.pinCode}
                    </div>
                  )}
                  {sub.slotAddresses?.dinner && (
                    <div>
                      <strong>Dinner:</strong> [{sub.slotAddresses.dinner.label}
                      ] {sub.slotAddresses.dinner.pinCode}
                    </div>
                  )}
                </div>

                {sub.status === "active" && (
                  <button
                    type="button"
                    onClick={() => handleQuickPauseTomorrow(sub._id)}
                    className="w-full py-2 rounded-lg border border-border-warm bg-surface hover:bg-canvas text-xs font-semibold text-ink transition cursor-pointer"
                  >
                    Pause Tomorrow (Auto-Extend)
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved Delivery Addresses */}
      <div className="bg-surface border border-border-warm rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand" />
            Saved Delivery Addresses
          </h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-brand text-white hover:bg-brand-dark transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Address
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleAddAddress}
            className="mb-6 p-4 rounded-xl bg-canvas border border-border-warm grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <select
              value={form.label}
              onChange={(e) =>
                setForm({ ...form, label: e.target.value as AddressLabel })
              }
              className="px-3 py-2 rounded-lg border border-border-warm bg-surface text-sm"
            >
              <option value="Home">Home</option>
              <option value="Office">Office</option>
              <option value="PG/Hostel">PG/Hostel</option>
              <option value="Other">Other</option>
            </select>
            <input
              required
              placeholder="Recipient Name"
              value={form.recipientName}
              onChange={(e) =>
                setForm({ ...form, recipientName: e.target.value })
              }
              className="px-3 py-2 rounded-lg border border-border-warm bg-surface text-sm"
            />
            <input
              required
              placeholder="10-digit Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border-warm bg-surface text-sm"
            />
            <input
              required
              placeholder="6-digit Pin Code (e.g. 395009)"
              value={form.pinCode}
              onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
              className="px-3 py-2 rounded-lg border border-border-warm bg-surface text-sm"
            />
            <input
              required
              placeholder="Flat / PG Room / Office Floor & Building"
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-border-warm bg-surface text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-2 py-2 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink/90 cursor-pointer"
            >
              Save Address
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {user?.addresses.map((addr) => (
            <div
              key={addr._id}
              className="p-4 rounded-xl border border-border-warm bg-canvas/40 flex justify-between items-start gap-3"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-soft text-brand-dark">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="text-[11px] font-semibold text-fresh">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-ink">
                  {addr.recipientName} • {addr.phone}
                </p>
                <p className="text-xs text-stone mt-0.5">{addr.line1}</p>
                <p className="font-mono text-xs text-ink mt-1">
                  {addr.city} — {addr.pinCode}
                </p>
              </div>
              <button
                onClick={() => handleDeleteAddress(addr._id)}
                className="text-stone hover:text-brand-dark p-1 cursor-pointer"
                title="Delete address"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    axios
      .post("/api/auth/refresh-token", {}, { withCredentials: true })
      .then((res) =>
        dispatch(
          setCredentials({
            user: res.data.user,
            accessToken: res.data.accessToken,
          }),
        ),
      )
      .catch(() => dispatch(clearCredentials()));
  }, [dispatch]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-canvas text-ink">
        <Navbar />
        <Routes>
          <Route path="/" element={<KitchenDiscoveryPage />} />
          <Route path="/kitchens/:slug" element={<KitchenDetailPage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute allowedRoles={["user"]} />}>
            <Route path="/dashboard" element={<SubscriberDashboard />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["provider"]} />}>
            <Route path="/provider" element={<ProviderDashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
