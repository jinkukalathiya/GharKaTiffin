import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ShieldCheck,
  Star,
  Clock,
  Package,
  MapPin,
  CalendarDays,
  Check,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { RootState } from '../../store';
import { cn } from '../../lib/utils';
import { CheckoutModal } from '../subscriptions/CheckoutModal';

interface DayMenu {
  day: string;
  lunchItems: string[];
  dinnerItems: string[];
}

interface MealPlanItem {
  _id: string;
  title: string;
  category: string;
  type: 'daily' | 'weekly' | 'monthly';
  mealSlot: 'lunch' | 'dinner' | 'both';
  price: number;
  totalMeals: number;
  inclusionsSummary: string;
  weeklyMenu: DayMenu[];
  allowedCustomizations: string[];
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function KitchenDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [checkoutPlan, setCheckoutPlan] = useState<MealPlanItem | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['kitchen-detail', slug],
    queryFn: async () => (await api.get(`/kitchens/${slug}`)).data,
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="h-72 rounded-2xl bg-surface border border-border-warm animate-pulse" />
      </div>
    );
  }

  if (isError || !data?.kitchen) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <h2 className="text-2xl font-bold text-ink mb-2">Kitchen not found</h2>
        <Link to="/" className="text-sm font-semibold text-brand hover:underline">
          ← Back to all kitchens
        </Link>
      </div>
    );
  }

  const { kitchen, plans } = data as { kitchen: any; plans: MealPlanItem[] };
  const activeMenuSource = plans[0]?.weeklyMenu || [];
  const currentDayMenu = activeMenuSource.find((d) => d.day === selectedDay);

  const handleSelectPlan = (plan: MealPlanItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setCheckoutPlan(plan);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 pb-20">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone hover:text-ink mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Kitchens
      </Link>

      {/* Kitchen Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface border border-border-warm rounded-2xl overflow-hidden mb-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 h-64 lg:h-auto bg-canvas">
            <img
              src={kitchen.coverImage}
              alt={kitchen.kitchenName}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-fresh-soft text-fresh">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  FSSAI #{kitchen.fssaiNumber}
                </span>
                {kitchen.dietaryTags.map((tag: string) => (
                  <span
                    key={tag}
                    className="text-xs font-semibold px-2.5 py-1 rounded-full bg-canvas border border-border-warm text-ink"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink mb-2">
                {kitchen.kitchenName}
              </h1>
              <p className="text-sm text-stone leading-relaxed mb-5">{kitchen.description}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-border-warm text-xs">
              <div>
                <span className="text-stone block">Rating</span>
                <span className="font-bold text-ink inline-flex items-center gap-1 mt-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {kitchen.ratingSummary.average} ({kitchen.ratingSummary.count})
                </span>
              </div>
              <div>
                <span className="text-stone block">Packaging</span>
                <span className="font-bold text-ink inline-flex items-center gap-1 mt-0.5">
                  <Package className="w-3.5 h-3.5 text-brand" />
                  {kitchen.packagingType}
                </span>
              </div>
              <div>
                <span className="text-stone block">Daily Cutoffs</span>
                <span className="font-mono font-bold text-ink inline-flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  {kitchen.cutoffTimes.lunch} / {kitchen.cutoffTimes.dinner}
                </span>
              </div>
              <div>
                <span className="text-stone block">Service Pin Codes</span>
                <span className="font-mono font-bold text-ink inline-flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-brand" />
                  {kitchen.servicePinCodes.join(', ')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 7-Day Rotating Menu Viewer */}
      <section className="bg-surface border border-border-warm rounded-2xl p-6 sm:p-8 mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-ink flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-brand" />
              Rotating 7-Day Sample Menu
            </h2>
            <p className="text-xs text-stone mt-0.5">
              Freshly prepared daily in small batches. Menus rotate every week to avoid monotony.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer',
                  selectedDay === day
                    ? 'bg-brand text-white'
                    : 'bg-canvas text-stone hover:text-ink border border-border-warm'
                )}
              >
                {day.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        {currentDayMenu ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-5 rounded-xl bg-canvas border border-border-warm">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
                  <Sun className="w-4 h-4" />
                  {selectedDay} Lunch Thali
                </span>
                <span className="font-mono text-[11px] text-stone">
                  Locks at {kitchen.cutoffTimes.lunch}
                </span>
              </div>
              <ul className="space-y-2">
                {currentDayMenu.lunchItems.map((item, i) => (
                  <li key={i} className="text-sm text-ink flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-5 rounded-xl bg-canvas border border-border-warm">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-fresh">
                  <Moon className="w-4 h-4" />
                  {selectedDay} Dinner Thali
                </span>
                <span className="font-mono text-[11px] text-stone">
                  Locks at {kitchen.cutoffTimes.dinner}
                </span>
              </div>
              <ul className="space-y-2">
                {currentDayMenu.dinnerItems.map((item, i) => (
                  <li key={i} className="text-sm text-ink flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-fresh" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p className="text-sm text-stone">Menu items for {selectedDay} will be updated soon.</p>
        )}
      </section>

      {/* Meal Plans Section */}
      <section>
        <h2 className="text-xl font-bold text-ink mb-4">Choose a Meal Subscription Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => {
            const perMeal = Math.round(plan.price / plan.totalMeals);
            const isSelected = checkoutPlan?._id === plan._id;

            return (
              <div
                key={plan._id}
                className={cn(
                  'bg-surface border rounded-2xl p-6 flex flex-col justify-between transition',
                  isSelected ? 'border-brand ring-2 ring-brand/20' : 'border-border-warm'
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-soft text-brand-dark">
                      {plan.type === 'daily' ? '1-Day Trial' : plan.type}
                    </span>
                    <span className="text-xs font-semibold capitalize text-stone">
                      {plan.mealSlot === 'both' ? 'Lunch & Dinner' : `${plan.mealSlot} Only`}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-ink mb-1">{plan.title}</h3>
                  <p className="text-xs text-stone leading-relaxed mb-4">{plan.inclusionsSummary}</p>

                  <div className="mb-4">
                    <span className="font-mono text-2xl font-extrabold text-ink">
                      ₹{plan.price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-stone ml-1.5">
                      ({plan.totalMeals} meal{plan.totalMeals > 1 ? 's' : ''} • ₹{perMeal}/meal)
                    </span>
                  </div>

                  {plan.allowedCustomizations?.length > 0 && (
                    <div className="space-y-1.5 pt-3 border-t border-border-warm mb-6">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone block">
                        Included Customizations
                      </span>
                      {plan.allowedCustomizations.map((c) => (
                        <div key={c} className="text-xs text-ink flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-fresh" />
                          {c}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectPlan(plan)}
                  className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {user ? 'Subscribe Now' : 'Sign In to Subscribe'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Subscription Checkout Modal */}
      {checkoutPlan && (
        <CheckoutModal
          kitchen={kitchen}
          plan={checkoutPlan}
          onClose={() => setCheckoutPlan(null)}
        />
      )}
    </div>
  );
}