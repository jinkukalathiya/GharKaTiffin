import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { motion } from "framer-motion";
import {
  X,
  Calendar,
  MapPin,
  Wallet,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { api } from "../../lib/api";
import type { RootState } from "../../store";
import { setCredentials } from "../../store/authSlice";

interface CheckoutModalProps {
  kitchen: any;
  plan: any;
  onClose: () => void;
}

export function CheckoutModal({ kitchen, plan, onClose }: CheckoutModalProps) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, accessToken } = useSelector((state: RootState) => state.auth);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultStart = tomorrow.toISOString().slice(0, 10);

  const defaultAddr =
    user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];
  const officeAddr =
    user?.addresses?.find((a) => a.label === "Office") || defaultAddr;
  const homeOrPgAddr =
    user?.addresses?.find(
      (a) => a.label === "PG/Hostel" || a.label === "Home",
    ) || defaultAddr;

  const [startDate, setStartDate] = useState(defaultStart);
  const [lunchAddressId, setLunchAddressId] = useState(officeAddr?._id || "");
  const [dinnerAddressId, setDinnerAddressId] = useState(
    homeOrPgAddr?._id || "",
  );
  const [spiceLevel, setSpiceLevel] = useState<"Mild" | "Medium" | "Spicy">(
    "Medium",
  );
  const [lessOil, setLessOil] = useState(false);
  const [noOnionGarlic, setNoOnionGarlic] = useState(false);
  const [customNotes, setCustomNotes] = useState("");
  const [useWalletCredits, setUseWalletCredits] = useState(
    (user?.walletBalance ?? 0) > 0,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsLunch = plan.mealSlot === "lunch" || plan.mealSlot === "both";
  const needsDinner = plan.mealSlot === "dinner" || plan.mealSlot === "both";

  const walletDiscount = useWalletCredits
    ? Math.min(user?.walletBalance ?? 0, Math.max(0, plan.price - 10))
    : 0;
  const finalPayable = plan.price - walletDiscount;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const orderRes = await api.post("/payments/create-order", {
        planId: plan._id,
        startDate,
        lunchAddressId: needsLunch ? lunchAddressId : undefined,
        dinnerAddressId: needsDinner ? dinnerAddressId : undefined,
        useWalletCredits,
        customizationPrefs: {
          spiceLevel,
          lessOil,
          noOnionGarlic,
          customNotes,
        },
      });

      const { simulatedMode, razorpayKeyId, order, prefill } = orderRes.data;

      if (simulatedMode) {
        const fakePaymentId = `pay_sim_${Date.now()}`;
        const verifyRes = await api.post("/payments/verify", {
          razorpay_order_id: order.id,
          razorpay_payment_id: fakePaymentId,
          razorpay_signature: "simulated_signature",
        });

        if (user && accessToken) {
          dispatch(
            setCredentials({
              user: { ...user, walletBalance: verifyRes.data.walletBalance },
              accessToken,
            }),
          );
        }

        navigate("/dashboard");
        return;
      }

      const RazorpayConstructor = (window as any).Razorpay;
      if (!RazorpayConstructor) {
        setError(
          "Razorpay SDK failed to load. Please refresh the page and try again.",
        );
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency,
        name: "GharKaTiffin",
        description: `${plan.title} — ${kitchen.kitchenName}`,
        order_id: order.id,
        prefill,
        theme: { color: "#D95D39" },
        handler: async (response: any) => {
          const verifyRes = await api.post("/payments/verify", {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (user && accessToken) {
            dispatch(
              setCredentials({
                user: { ...user, walletBalance: verifyRes.data.walletBalance },
                accessToken,
              }),
            );
          }
          navigate("/dashboard");
        },
      };

      const rzp = new RazorpayConstructor(options);
      rzp.open();
    } catch (err: any) {
      console.error("Checkout error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to initiate subscription checkout.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-surface border border-border-warm rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-xl my-8"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-border-warm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
              {kitchen.kitchenName}
            </span>
            <h2 className="text-xl font-extrabold text-ink">{plan.title}</h2>
            <p className="text-xs text-stone mt-0.5">
              {plan.inclusionsSummary}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-stone hover:text-ink p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-brand-soft border border-brand/20 text-brand-dark text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!user?.addresses?.length ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm font-semibold text-ink">
              You haven&apos;t added a delivery address yet.
            </p>
            <p className="text-xs text-stone">
              Add your PG/Hostel or Office address in your dashboard first
              (serviceable pin codes:{" "}
              <span className="font-mono">
                {kitchen.servicePinCodes.join(", ")}
              </span>
              ).
            </p>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-4 py-2 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
            >
              Add Delivery Address
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="mt-5 space-y-5">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand" />
                Subscription Start Date
              </label>
              <input
                type="date"
                required
                min={defaultStart}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div className="space-y-3">
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone">
                <MapPin className="w-3.5 h-3.5 text-brand" />
                Smart Slot Delivery Routing (Office vs. PG/Home)
              </label>

              {needsLunch && (
                <div>
                  <span className="text-xs font-semibold text-ink block mb-1">
                    Lunch Delivery Address
                  </span>
                  <select
                    value={lunchAddressId}
                    onChange={(e) => setLunchAddressId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-xs"
                  >
                    {user.addresses.map((a) => (
                      <option key={a._id} value={a._id}>
                        [{a.label}] {a.line1} ({a.pinCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {needsDinner && (
                <div>
                  <span className="text-xs font-semibold text-ink block mb-1">
                    Dinner Delivery Address
                  </span>
                  <select
                    value={dinnerAddressId}
                    onChange={(e) => setDinnerAddressId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-xs"
                  >
                    {user.addresses.map((a) => (
                      <option key={a._id} value={a._id}>
                        [{a.label}] {a.line1} ({a.pinCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-canvas border border-border-warm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                  Spice Tolerance
                </span>
                <div className="flex gap-1.5">
                  {(["Mild", "Medium", "Spicy"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSpiceLevel(lvl)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        spiceLevel === lvl
                          ? "bg-brand text-white"
                          : "bg-surface border border-border-warm text-stone"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lessOil}
                    onChange={(e) => setLessOil(e.target.checked)}
                    className="accent-brand"
                  />
                  Less Oil / Ghee
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noOnionGarlic}
                    onChange={(e) => setNoOnionGarlic(e.target.checked)}
                    className="accent-brand"
                  />
                  No Onion / Garlic
                </label>
              </div>

              <input
                type="text"
                placeholder="Chef note (e.g., pack 1 extra roti or keep salad separate)"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-border-warm bg-surface text-xs"
              />
            </div>

            <div className="p-4 rounded-xl bg-fresh-soft/60 border border-fresh/20 space-y-2 text-xs">
              {(user?.walletBalance ?? 0) > 0 && (
                <label className="flex items-center justify-between cursor-pointer pb-2 border-b border-fresh/15">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-fresh">
                    <Wallet className="w-4 h-4" />
                    Apply Wallet Credits (Available: ₹{user.walletBalance})
                  </span>
                  <input
                    type="checkbox"
                    checked={useWalletCredits}
                    onChange={(e) => setUseWalletCredits(e.target.checked)}
                    className="accent-fresh w-4 h-4"
                  />
                </label>
              )}

              <div className="flex justify-between text-stone">
                <span>Plan Price ({plan.totalMeals} meals)</span>
                <span className="font-mono">₹{plan.price}</span>
              </div>
              {walletDiscount > 0 && (
                <div className="flex justify-between text-fresh font-semibold">
                  <span>Wallet Credit Applied</span>
                  <span className="font-mono">- ₹{walletDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-ink pt-1">
                <span>Total Payable</span>
                <span className="font-mono">₹{finalPayable}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {loading
                ? "Processing Payment..."
                : `Pay ₹${finalPayable} & Start Subscription`}
            </button>

            <p className="text-[11px] text-center text-stone flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-fresh" />
              Pause any day before kitchen cutoff to auto-extend your plan end
              date.
            </p>
          </form>
        )}
      </motion.div>
    </div>
  );
}