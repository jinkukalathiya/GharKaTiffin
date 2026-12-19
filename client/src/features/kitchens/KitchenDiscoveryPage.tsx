import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Clock,
  RefreshCw,
  Package,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { api } from "../../lib/api";
import type { RootState } from "../../store";
import { cn } from "../../lib/utils";

interface KitchenCard {
  _id: string;
  kitchenName: string;
  slug: string;
  tagline: string;
  coverImage: string;
  dietaryTags: string[];
  cuisineSpecialties: string[];
  packagingType: "Steel Dabba" | "Spill-Proof Meal Box";
  city: string;
  servicePinCodes: string[];
  cutoffTimes: { lunch: string; dinner: string };
  ratingSummary: { average: number; count: number; repeatRatePercent: number };
  startingMonthlyPrice: number | null;
  trialPrice: number | null;
}

const DIETARY_FILTERS = [
  "All",
  "Pure Veg",
  "Jain",
  "Satvik",
  "High-Protein",
  "Egg",
  "Non-Veg",
];
const SLOT_FILTERS = [
  { value: "", label: "All Slots" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "both", label: "Lunch + Dinner" },
];

export function KitchenDiscoveryPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const defaultAddrPin =
    user?.addresses?.find((a) => a.isDefault)?.pinCode ||
    user?.addresses?.[0]?.pinCode ||
    "";

  const [pinCode, setPinCode] = useState(defaultAddrPin);
  const [searchQuery, setSearchQuery] = useState("");
  const [dietaryTag, setDietaryTag] = useState("All");
  const [mealSlot, setMealSlot] = useState("");

  useEffect(() => {
    if (defaultAddrPin && !pinCode) {
      setPinCode(defaultAddrPin);
    }
  }, [defaultAddrPin]);

  const { data: metaData } = useQuery({
    queryKey: ["discovery-metadata"],
    queryFn: async () => (await api.get("/kitchens/metadata")).data,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["public-kitchens", pinCode, searchQuery, dietaryTag, mealSlot],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (pinCode.trim()) params.pinCode = pinCode.trim();
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (dietaryTag !== "All") params.dietaryTag = dietaryTag;
      if (mealSlot) params.mealSlot = mealSlot;
      const res = await api.get("/kitchens", { params });
      return res.data as { kitchens: KitchenCard[]; count: number };
    },
  });

  const popularPins: string[] = metaData?.zones?.[0]?.pinCodes || [
    "395009",
    "395007",
    "395001",
  ];

  return (
    <div className="pb-20">
      {/* Editorial Hero Section */}
      <section className="border-b border-border-warm bg-gradient-to-b from-brand-soft/60 via-canvas to-canvas pt-12 pb-14 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-border-warm text-xs font-semibold text-fresh shadow-2xs mb-5">
              <ShieldCheck className="w-4 h-4" />
              100% FSSAI-Verified Home Kitchens • One-Tap Pause & Auto-Extend
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-ink leading-[1.12] mb-4">
              Real <span className="text-brand">ghar ka khana</span>, delivered
              to your PG or office desk.
            </h1>

            <p className="text-base sm:text-lg text-stone leading-relaxed mb-8">
              Subscribe to rotating 7-day homemade tiffin plans cooked by
              verified local home chefs. Pause anytime before cutoff, customize
              spice or roti count, and never waste a meal.
            </p>
          </motion.div>

          {/* Search & Pin Code Bar */}
          <div className="bg-surface border border-border-warm rounded-2xl p-3 shadow-sm max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-canvas border border-border-warm">
              <MapPin className="w-4 h-4 text-brand shrink-0" />
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit Pin Code"
                className="w-full bg-transparent text-sm font-mono font-medium focus:outline-none"
              />
              {pinCode && (
                <button
                  type="button"
                  onClick={() => setPinCode("")}
                  className="text-xs text-stone hover:text-ink cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="md:col-span-8 flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-canvas border border-border-warm">
              <Search className="w-4 h-4 text-stone shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by kitchen name, Gujarati, Jain, phulka thali..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Pin-Code Pills */}
          <div className="flex flex-wrap items-center gap-2 mt-4 text-xs text-stone">
            <span className="font-medium">Active pilot pin codes:</span>
            {popularPins.map((pin) => (
              <button
                key={pin}
                type="button"
                onClick={() => setPinCode(pinCode === pin ? "" : pin)}
                className={cn(
                  "font-mono px-2.5 py-1 rounded-lg border transition cursor-pointer",
                  pinCode === pin
                    ? "bg-brand text-white border-brand"
                    : "bg-surface border-border-warm text-ink hover:border-brand/50",
                )}
              >
                {pin}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Filter Bar & Kitchen Grid */}
      <section className="max-w-6xl mx-auto px-6 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          {/* Dietary Tags */}
          <div className="flex flex-wrap items-center gap-2">
            {DIETARY_FILTERS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setDietaryTag(tag)}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer",
                  dietaryTag === tag
                    ? "bg-ink text-white border-ink"
                    : "bg-surface text-stone border-border-warm hover:text-ink",
                )}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Meal Slot Selector */}
          <div className="flex items-center gap-1.5 bg-surface border border-border-warm p-1 rounded-xl">
            {SLOT_FILTERS.map((slot) => (
              <button
                key={slot.value}
                type="button"
                onClick={() => setMealSlot(slot.value)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer",
                  mealSlot === slot.value
                    ? "bg-brand text-white"
                    : "text-stone hover:text-ink",
                )}
              >
                {slot.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-ink">
            {isLoading
              ? "Finding home kitchens..."
              : `${data?.count ?? 0} Verified Kitchen${data?.count === 1 ? "" : "s"} Available`}
            {pinCode && (
              <span className="text-brand font-mono ml-2">in {pinCode}</span>
            )}
          </h2>
        </div>

        {/* Kitchen Cards Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl bg-surface border border-border-warm animate-pulse"
              />
            ))}
          </div>
        ) : data?.kitchens.length === 0 ? (
          <div className="bg-surface border border-border-warm rounded-2xl p-12 text-center">
            <p className="text-lg font-bold text-ink mb-1">
              No kitchens matched your filters
            </p>
            <p className="text-sm text-stone mb-5">
              Try clearing your pin code filter or switching dietary tags to
              explore all active home chefs.
            </p>
            <button
              type="button"
              onClick={() => {
                setPinCode("");
                setDietaryTag("All");
                setMealSlot("");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:bg-brand-dark cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {data?.kitchens.map((kitchen, idx) => (
              <motion.div
                key={kitchen._id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
                <Link
                  to={`/kitchens/${kitchen.slug}`}
                  className="group block bg-surface border border-border-warm rounded-2xl overflow-hidden hover:border-brand/40 hover:shadow-md transition"
                >
                  {/* Cover Image + Top Badges */}
                  <div className="relative h-52 overflow-hidden bg-canvas">
                    <img
                      src={kitchen.coverImage}
                      alt={kitchen.kitchenName}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      {kitchen.dietaryTags.map((tag) => (
                        <span
                          key={tag}
                          className={cn(
                            "text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-md shadow-2xs",
                            tag === "Jain" || tag === "Satvik"
                              ? "bg-jain-soft/95 text-jain"
                              : "bg-fresh-soft/95 text-fresh",
                          )}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-surface/95 backdrop-blur-md text-xs font-bold text-ink flex items-center gap-1 shadow-2xs">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {kitchen.ratingSummary.average.toFixed(1)}
                      <span className="text-stone font-normal">
                        ({kitchen.ratingSummary.count})
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <h3 className="text-xl font-bold text-ink group-hover:text-brand transition">
                          {kitchen.kitchenName}
                        </h3>
                        <p className="text-xs text-stone line-clamp-1 mt-0.5">
                          {kitchen.tagline}
                        </p>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-canvas border border-border-warm flex items-center justify-center text-stone group-hover:bg-brand group-hover:text-white group-hover:border-brand transition shrink-0">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>

                    {/* Trust & Operational Pills */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone my-4 py-3 border-y border-border-warm">
                      <span className="inline-flex items-center gap-1 text-fresh font-semibold">
                        <RefreshCw className="w-3.5 h-3.5" />
                        {kitchen.ratingSummary.repeatRatePercent}% Renew Monthly
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3.5 h-3.5 text-brand" />
                        {kitchen.packagingType}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        Lunch cutoff {kitchen.cutoffTimes.lunch}
                      </span>
                    </div>

                    {/* Pricing Footer */}
                    <div className="flex items-center justify-between">
                      <div>
                        {kitchen.startingMonthlyPrice ? (
                          <div>
                            <span className="text-[11px] uppercase tracking-wider text-stone block">
                              Monthly Plans From
                            </span>
                            <span className="font-mono font-bold text-lg text-ink">
                              ₹
                              {kitchen.startingMonthlyPrice.toLocaleString(
                                "en-IN",
                              )}
                            </span>
                            <span className="text-xs text-stone">/mo</span>
                          </div>
                        ) : (
                          <span className="text-xs text-stone">
                            View Meal Plans
                          </span>
                        )}
                      </div>

                      {kitchen.trialPrice && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-brand-soft text-brand-dark">
                          <Sparkles className="w-3.5 h-3.5" />
                          1-Day Trial ₹{kitchen.trialPrice}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
