import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ChefHat,
  ShieldCheck,
  Clock,
  AlertTriangle,
  Plus,
  CheckCircle2,
  CalendarDays,
  Utensils,
  Save,
  X,
} from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { DailyPrepPanel } from "./DailyPrepPanel";
import { EarningsPanel } from "./EarningsPanel";

const DIETARY_OPTIONS = [
  "Pure Veg",
  "Jain",
  "Satvik",
  "High-Protein",
  "Egg",
  "Non-Veg",
] as const;

const PLAN_CATEGORIES = [
  "Standard Home Thali",
  "Jain Special",
  "Executive Office Lunch",
  "Student Budget Plan",
  "Fitness / High-Protein",
  "Regional Speciality",
] as const;

interface DayMenu {
  day: string;
  lunchItems: string[];
  dinnerItems: string[];
}

interface MealPlanRecord {
  _id: string;
  title: string;
  type: "daily" | "weekly" | "monthly";
  mealSlot: "lunch" | "dinner" | "both";
  price: number;
  totalMeals: number;
  inclusionsSummary: string;
  isActive: boolean;
  weeklyMenu?: DayMenu[];
}

interface ApiErrorShape {
  response?: {
    data?: {
      message?: string;
      errors?: Array<{ message?: string }>;
    };
  };
}

export function ProviderDashboardPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<
    "profile" | "plans" | "prep" | "earnings"
  >("profile");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["provider-kitchen"],
    queryFn: async () => (await api.get("/providers/kitchen")).data,
  });

  const kitchen = data?.kitchen;
  const plans: MealPlanRecord[] = data?.plans || [];

  // Kitchen Profile Form State
  const [kitchenForm, setKitchenForm] = useState({
    kitchenName: "",
    tagline: "",
    description: "",
    fssaiNumber: "",
    fssaiExpiry: "2028-12-31",
    fssaiDocUrl: "https://placehold.co/600x400?text=FSSAI+Certificate",
    coverImage:
      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1000&q=80",
    dietaryTags: ["Pure Veg"] as string[],
    cuisineSpecialties: "Gujarati, North Indian",
    packagingType: "Spill-Proof Meal Box" as
      | "Steel Dabba"
      | "Spill-Proof Meal Box",
    city: "Surat",
    servicePinCodes: ["395009"],
    dailyCapacity: 40,
    lunchCutoff: "09:00",
    dinnerCutoff: "16:00",
    isAcceptingOrders: true,
  });
  const [pinInput, setPinInput] = useState("");

  useEffect(() => {
    if (kitchen) {
      setKitchenForm({
        kitchenName: kitchen.kitchenName || "",
        tagline: kitchen.tagline || "",
        description: kitchen.description || "",
        fssaiNumber: kitchen.fssaiNumber || "",
        fssaiExpiry: kitchen.fssaiExpiry
          ? kitchen.fssaiExpiry.slice(0, 10)
          : "2028-12-31",
        fssaiDocUrl:
          kitchen.documents?.[0]?.url ||
          "https://placehold.co/600x400?text=FSSAI+Certificate",
        coverImage: kitchen.coverImage || "",
        dietaryTags: kitchen.dietaryTags || ["Pure Veg"],
        cuisineSpecialties: (kitchen.cuisineSpecialties || []).join(", "),
        packagingType: kitchen.packagingType || "Spill-Proof Meal Box",
        city: kitchen.city || "Surat",
        servicePinCodes: kitchen.servicePinCodes || [],
        dailyCapacity: kitchen.dailyCapacity || 40,
        lunchCutoff: kitchen.cutoffTimes?.lunch || "09:00",
        dinnerCutoff: kitchen.cutoffTimes?.dinner || "16:00",
        isAcceptingOrders: kitchen.isAcceptingOrders ?? true,
      });
    }
  }, [kitchen]);

  // New Meal Plan Form State
  const [showNewPlan, setShowNewPlan] = useState(false);
  const [planForm, setPlanForm] = useState({
    title: "",
    category: "Standard Home Thali",
    type: "monthly" as "daily" | "weekly" | "monthly",
    mealSlot: "lunch" as "lunch" | "dinner" | "both",
    price: 2400,
    totalMeals: 26,
    inclusionsSummary:
      "4 Ghee Phulka Rotis, 1 Sabzi, Dal, Steamed Rice & Salad",
    allowedCustomizations: "Less Oil, Mild Spice, Extra 2 Rotis",
  });

  // 7-Day Menu Editor State
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [menuDraft, setMenuDraft] = useState<DayMenu[]>([]);

  const saveKitchenMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        kitchenName: kitchenForm.kitchenName,
        tagline: kitchenForm.tagline,
        description: kitchenForm.description,
        fssaiNumber: kitchenForm.fssaiNumber,
        fssaiExpiry: kitchenForm.fssaiExpiry,
        fssaiDocUrl: kitchenForm.fssaiDocUrl,
        coverImage: kitchenForm.coverImage,
        dietaryTags: kitchenForm.dietaryTags,
        cuisineSpecialties: kitchenForm.cuisineSpecialties
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        packagingType: kitchenForm.packagingType,
        city: kitchenForm.city,
        servicePinCodes: kitchenForm.servicePinCodes,
        dailyCapacity: Number(kitchenForm.dailyCapacity),
        cutoffTimes: {
          lunch: kitchenForm.lunchCutoff,
          dinner: kitchenForm.dinnerCutoff,
        },
        isAcceptingOrders: kitchenForm.isAcceptingOrders,
      };
      return (await api.post("/providers/kitchen", payload)).data;
    },
    onSuccess: (res) => {
      setFeedback({ type: "success", text: res.message || "Kitchen saved!" });
      queryClient.invalidateQueries({ queryKey: ["provider-kitchen"] });
    },
    onError: (err: unknown) => {
      const apiErr = err as ApiErrorShape;
      const firstErr = apiErr.response?.data?.errors?.[0]?.message;
      setFeedback({
        type: "error",
        text:
          firstErr ||
          apiErr.response?.data?.message ||
          "Could not save kitchen profile.",
      });
    },
  });

  const createPlanMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...planForm,
        price: Number(planForm.price),
        totalMeals: Number(planForm.totalMeals),
        allowedCustomizations: planForm.allowedCustomizations
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      return (await api.post("/providers/plans", payload)).data;
    },
    onSuccess: () => {
      setShowNewPlan(false);
      setPlanForm({ ...planForm, title: "" });
      setFeedback({ type: "success", text: "New meal plan published!" });
      queryClient.invalidateQueries({ queryKey: ["provider-kitchen"] });
    },
    onError: (err: unknown) => {
      const apiErr = err as ApiErrorShape;
      setFeedback({
        type: "error",
        text: apiErr.response?.data?.message || "Could not create meal plan.",
      });
    },
  });

  const togglePlanMutation = useMutation({
    mutationFn: async (planId: string) =>
      (await api.patch(`/providers/plans/${planId}/toggle`)).data,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["provider-kitchen"] }),
  });

  const saveMenuMutation = useMutation({
    mutationFn: async () =>
      (
        await api.put(`/providers/plans/${editingPlanId}/menu`, {
          weeklyMenu: menuDraft,
        })
      ).data,
    onSuccess: () => {
      setEditingPlanId(null);
      setFeedback({ type: "success", text: "7-Day rotating menu updated!" });
      queryClient.invalidateQueries({ queryKey: ["provider-kitchen"] });
    },
  });

  const addPinCode = () => {
    if (
      /^[1-9][0-9]{5}$/.test(pinInput) &&
      !kitchenForm.servicePinCodes.includes(pinInput)
    ) {
      setKitchenForm({
        ...kitchenForm,
        servicePinCodes: [...kitchenForm.servicePinCodes, pinInput],
      });
      setPinInput("");
    }
  };

  const toggleDietary = (tag: string) => {
    const exists = kitchenForm.dietaryTags.includes(tag);
    setKitchenForm({
      ...kitchenForm,
      dietaryTags: exists
        ? kitchenForm.dietaryTags.filter((t) => t !== tag)
        : [...kitchenForm.dietaryTags, tag],
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="h-64 rounded-2xl bg-surface border border-border-warm animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 pb-20">
      {/* Header & Verification Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink flex items-center gap-2.5">
            <ChefHat className="w-7 h-7 text-brand" />
            {kitchen ? kitchen.kitchenName : "Register Your Home Kitchen"}
          </h1>
          <p className="text-sm text-stone mt-1">
            Manage FSSAI compliance, serviceable pin codes, cutoff locks, daily
            prep sheets, and payouts.
          </p>
        </div>

        {kitchen && (
          <div
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border",
              kitchen.verificationStatus === "approved"
                ? "bg-fresh-soft text-fresh border-fresh/20"
                : kitchen.verificationStatus === "pending"
                  ? "bg-jain-soft text-jain border-jain/20"
                  : "bg-brand-soft text-brand-dark border-brand/20",
            )}
          >
            {kitchen.verificationStatus === "approved" ? (
              <>
                <ShieldCheck className="w-4 h-4" /> FSSAI Verified & Live
              </>
            ) : kitchen.verificationStatus === "pending" ? (
              <>
                <Clock className="w-4 h-4" /> Pending Admin FSSAI Review
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4" /> Status:{" "}
                {kitchen.verificationStatus}
              </>
            )}
          </div>
        )}
      </div>

      {kitchen?.rejectionReason && (
        <div className="mb-6 p-4 rounded-xl bg-brand-soft border border-brand/30 text-brand-dark text-sm">
          <strong>Admin Review Note:</strong> {kitchen.rejectionReason}
        </div>
      )}

      {feedback && (
        <div
          className={cn(
            "mb-6 p-4 rounded-xl text-sm flex items-center justify-between border",
            feedback.type === "success"
              ? "bg-fresh-soft border-fresh/20 text-fresh"
              : "bg-brand-soft border-brand/20 text-brand-dark",
          )}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border-warm mb-8">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={cn(
            "px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer",
            activeTab === "profile"
              ? "border-brand text-brand"
              : "border-transparent text-stone hover:text-ink",
          )}
        >
          1. Kitchen Profile & FSSAI KYC
        </button>
        <button
          type="button"
          disabled={!kitchen}
          onClick={() => setActiveTab("plans")}
          className={cn(
            "px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer disabled:opacity-40",
            activeTab === "plans"
              ? "border-brand text-brand"
              : "border-transparent text-stone hover:text-ink",
          )}
        >
          2. Meal Plans & 7-Day Menu ({plans.length})
        </button>
        <button
          type="button"
          disabled={!kitchen}
          onClick={() => setActiveTab("prep")}
          className={cn(
            "px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer disabled:opacity-40",
            activeTab === "prep"
              ? "border-brand text-brand"
              : "border-transparent text-stone hover:text-ink",
          )}
        >
          3. Daily Prep Sheet
        </button>
        <button
          type="button"
          disabled={!kitchen}
          onClick={() => setActiveTab("earnings")}
          className={cn(
            "px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer disabled:opacity-40",
            activeTab === "earnings"
              ? "border-brand text-brand"
              : "border-transparent text-stone hover:text-ink",
          )}
        >
          4. Earnings & Payouts
        </button>
      </div>

      {/* TAB 1: KITCHEN PROFILE & KYC */}
      {activeTab === "profile" && (
        <motion.form
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onSubmit={(e) => {
            e.preventDefault();
            saveKitchenMutation.mutate();
          }}
          className="bg-surface border border-border-warm rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Kitchen Name *
              </label>
              <input
                required
                value={kitchenForm.kitchenName}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    kitchenName: e.target.value,
                  })
                }
                placeholder="e.g., Maa Annapurna's Home Kitchen"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Tagline
              </label>
              <input
                value={kitchenForm.tagline}
                onChange={(e) =>
                  setKitchenForm({ ...kitchenForm, tagline: e.target.value })
                }
                placeholder="Homestyle phulka thalis cooked in pure groundnut oil"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Kitchen Story & Hygiene Standards *
              </label>
              <textarea
                required
                rows={3}
                value={kitchenForm.description}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    description: e.target.value,
                  })
                }
                placeholder="Describe your cooking oil, ingredients, separate Jain utensils, and daily hygiene..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                14-Digit FSSAI Registration / License Number *
              </label>
              <input
                required
                maxLength={14}
                value={kitchenForm.fssaiNumber}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    fssaiNumber: e.target.value.replace(/\D/g, ""),
                  })
                }
                placeholder="10724021000451"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                FSSAI Valid Until *
              </label>
              <input
                type="date"
                required
                value={kitchenForm.fssaiExpiry}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    fssaiExpiry: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                FSSAI Certificate Document URL *
              </label>
              <input
                type="url"
                required
                value={kitchenForm.fssaiDocUrl}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    fssaiDocUrl: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Kitchen / Thali Cover Photo URL *
              </label>
              <input
                type="url"
                required
                value={kitchenForm.coverImage}
                onChange={(e) =>
                  setKitchenForm({ ...kitchenForm, coverImage: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>
          </div>

          {/* Dietary Tags */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-2">
              Dietary Tags *
            </label>
            <div className="flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map((tag) => {
                const active = kitchenForm.dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleDietary(tag)}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer",
                      active
                        ? "bg-fresh text-white border-fresh"
                        : "bg-canvas text-stone border-border-warm hover:text-ink",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Logistics, Capacity & Cutoff Times */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-border-warm">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                City *
              </label>
              <input
                required
                value={kitchenForm.city}
                onChange={(e) =>
                  setKitchenForm({ ...kitchenForm, city: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Max Daily Tiffins *
              </label>
              <input
                type="number"
                min={5}
                max={500}
                required
                value={kitchenForm.dailyCapacity}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    dailyCapacity: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Lunch Cutoff (IST) *
              </label>
              <input
                type="time"
                required
                value={kitchenForm.lunchCutoff}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    lunchCutoff: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-1.5">
                Dinner Cutoff (IST) *
              </label>
              <input
                type="time"
                required
                value={kitchenForm.dinnerCutoff}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    dinnerCutoff: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
              />
            </div>
          </div>

          {/* Serviceable Pin Codes */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone mb-2">
              Serviceable Pin Codes *
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {kitchenForm.servicePinCodes.map((pin) => (
                <span
                  key={pin}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-3 py-1 rounded-lg bg-brand-soft text-brand-dark"
                >
                  {pin}
                  <button
                    type="button"
                    onClick={() =>
                      setKitchenForm({
                        ...kitchenForm,
                        servicePinCodes: kitchenForm.servicePinCodes.filter(
                          (p) => p !== pin,
                        ),
                      })
                    }
                    className="hover:text-ink cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 max-w-xs">
              <input
                type="text"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="Add 6-digit pin"
                className="flex-1 px-3 py-2 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
              />
              <button
                type="button"
                onClick={addPinCode}
                className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-border-warm flex items-center justify-between">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={kitchenForm.isAcceptingOrders}
                onChange={(e) =>
                  setKitchenForm({
                    ...kitchenForm,
                    isAcceptingOrders: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-brand"
              />
              Accepting new subscriptions
            </label>

            <button
              type="submit"
              disabled={saveKitchenMutation.isPending}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saveKitchenMutation.isPending
                ? "Saving..."
                : "Save Kitchen Profile"}
            </button>
          </div>
        </motion.form>
      )}

      {/* TAB 2: MEAL PLANS & 7-DAY MENU BUILDER */}
      {activeTab === "plans" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">
              Your Subscription Plans
            </h2>
            <button
              type="button"
              onClick={() => setShowNewPlan(!showNewPlan)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Meal Plan
            </button>
          </div>

          {showNewPlan && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createPlanMutation.mutate();
              }}
              className="bg-surface border border-border-warm rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase text-stone mb-1">
                  Plan Title *
                </label>
                <input
                  required
                  value={planForm.title}
                  onChange={(e) =>
                    setPlanForm({ ...planForm, title: e.target.value })
                  }
                  placeholder="e.g., Executive Office Lunch (26 Days)"
                  className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-stone mb-1">
                  Category
                </label>
                <select
                  value={planForm.category}
                  onChange={(e) =>
                    setPlanForm({ ...planForm, category: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-sm"
                >
                  {PLAN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-stone mb-1">
                  Duration Tier
                </label>
                <select
                  value={planForm.type}
                  onChange={(e) =>
                    setPlanForm({
                      ...planForm,
                      type: e.target.value as "daily" | "weekly" | "monthly",
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-sm"
                >
                  <option value="daily">Daily (1-Day Trial)</option>
                  <option value="weekly">Weekly (7 Days)</option>
                  <option value="monthly">Monthly (26–30 Days)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-stone mb-1">
                  Meal Slot
                </label>
                <select
                  value={planForm.mealSlot}
                  onChange={(e) =>
                    setPlanForm({
                      ...planForm,
                      mealSlot: e.target.value as "lunch" | "dinner" | "both",
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-sm"
                >
                  <option value="lunch">Lunch Only</option>
                  <option value="dinner">Dinner Only</option>
                  <option value="both">Both Lunch & Dinner</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold uppercase text-stone mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min={40}
                    required
                    value={planForm.price}
                    onChange={(e) =>
                      setPlanForm({
                        ...planForm,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-stone mb-1">
                    Total Meals
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={planForm.totalMeals}
                    onChange={(e) =>
                      setPlanForm({
                        ...planForm,
                        totalMeals: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-border-warm bg-canvas/50 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold uppercase text-stone mb-1">
                  Standard Thali Inclusions *
                </label>
                <input
                  required
                  value={planForm.inclusionsSummary}
                  onChange={(e) =>
                    setPlanForm({
                      ...planForm,
                      inclusionsSummary: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-border-warm bg-canvas/50 text-sm"
                />
              </div>

              <div className="md:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewPlan(false)}
                  className="px-4 py-2 rounded-xl border border-border-warm text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
                >
                  Publish Plan
                </button>
              </div>
            </form>
          )}

          {/* Plans List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {plans.map((plan) => (
              <div
                key={plan._id}
                className="bg-surface border border-border-warm rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase px-2.5 py-1 rounded-full bg-brand-soft text-brand-dark">
                      {plan.type} • {plan.mealSlot}
                    </span>
                    <button
                      type="button"
                      onClick={() => togglePlanMutation.mutate(plan._id)}
                      className={cn(
                        "text-xs font-semibold px-2.5 py-1 rounded-full cursor-pointer",
                        plan.isActive
                          ? "bg-fresh-soft text-fresh"
                          : "bg-canvas text-stone border border-border-warm",
                      )}
                    >
                      {plan.isActive ? "Active" : "Paused"}
                    </button>
                  </div>

                  <h3 className="text-lg font-bold text-ink">{plan.title}</h3>
                  <p className="text-xs text-stone mt-1">
                    {plan.inclusionsSummary}
                  </p>

                  <div className="font-mono text-xl font-extrabold text-ink my-3">
                    ₹{plan.price.toLocaleString("en-IN")}{" "}
                    <span className="text-xs font-sans font-normal text-stone">
                      for {plan.totalMeals} meals
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingPlanId(plan._id);
                    setMenuDraft(plan.weeklyMenu || []);
                  }}
                  className="w-full py-2 px-3 rounded-xl border border-border-warm hover:bg-canvas text-xs font-semibold text-ink flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4 text-brand" />
                  Edit 7-Day Rotating Menu
                </button>
              </div>
            ))}
          </div>

          {/* 7-Day Menu Editor Drawer/Card */}
          {editingPlanId && (
            <div className="bg-surface border-2 border-brand/30 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-ink flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-brand" />
                  7-Day Rotating Menu Editor (Comma-separated dishes)
                </h3>
                <button
                  onClick={() => setEditingPlanId(null)}
                  className="text-stone hover:text-ink cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                {menuDraft.map((dayEntry, idx) => (
                  <div
                    key={dayEntry.day}
                    className="p-4 rounded-xl bg-canvas border border-border-warm grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-2 font-bold text-sm text-ink">
                      {dayEntry.day}
                    </div>
                    <div className="md:col-span-5">
                      <label className="block text-[10px] font-bold uppercase text-brand mb-1">
                        Lunch Items
                      </label>
                      <input
                        value={dayEntry.lunchItems.join(", ")}
                        onChange={(e) => {
                          const updated = [...menuDraft];
                          updated[idx] = {
                            ...dayEntry,
                            lunchItems: e.target.value
                              .split(",")
                              .map((s) => s.trim()),
                          };
                          setMenuDraft(updated);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-border-warm bg-surface text-xs"
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label className="block text-[10px] font-bold uppercase text-fresh mb-1">
                        Dinner Items
                      </label>
                      <input
                        value={dayEntry.dinnerItems.join(", ")}
                        onChange={(e) => {
                          const updated = [...menuDraft];
                          updated[idx] = {
                            ...dayEntry,
                            dinnerItems: e.target.value
                              .split(",")
                              .map((s) => s.trim()),
                          };
                          setMenuDraft(updated);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-border-warm bg-surface text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlanId(null)}
                  className="px-4 py-2 rounded-xl border border-border-warm text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => saveMenuMutation.mutate()}
                  disabled={saveMenuMutation.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {saveMenuMutation.isPending
                    ? "Saving Menu..."
                    : "Save 7-Day Menu"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DAILY PREP SHEET */}
      {activeTab === "prep" && <DailyPrepPanel />}

      {/* TAB 4: EARNINGS & PAYOUTS */}
      {activeTab === "earnings" && <EarningsPanel />}
    </div>
  );
}
