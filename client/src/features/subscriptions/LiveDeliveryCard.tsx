import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { Truck, KeyRound } from "lucide-react";
import { api } from "../../lib/api";
import type { RootState } from "../../store";
import { cn } from "../../lib/utils";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const STEPS = [
  "Scheduled",
  "Preparing",
  "Packed",
  "Out for Delivery",
  "Delivered",
] as const;

export function LiveDeliveryCard() {
  const { user } = useSelector((state: RootState) => state.auth);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["my-deliveries"],
    queryFn: async () => (await api.get("/subscriptions/my-deliveries")).data,
  });

  useEffect(() => {
    if (!user?.id) return;
    const socket = io(SOCKET_URL, {
      query: { userId: user.id },
      withCredentials: true,
    });

    socket.on("order:status-updated", () => {
      queryClient.invalidateQueries({ queryKey: ["my-deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["my-subscriptions"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id, queryClient]);

  const deliveries = data?.deliveries || [];
  if (deliveries.length === 0) return null;

  return (
    <div className="bg-surface border border-border-warm rounded-2xl p-6 mb-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-ink flex items-center gap-2">
          <Truck className="w-5 h-5 text-brand" />
          Live Tiffin Delivery Tracker
        </h2>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-fresh-soft text-fresh">
          <span className="w-1.5 h-1.5 rounded-full bg-fresh animate-pulse" />
          Live Updates Active
        </span>
      </div>

      <div className="space-y-4">
        {deliveries.slice(0, 3).map((order: any) => {
          const currentIdx = STEPS.indexOf(order.deliveryStatus);

          return (
            <div
              key={order._id}
              className="p-5 rounded-xl bg-canvas border border-border-warm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                    {order.date} • {order.mealSlot}
                  </span>
                  <h3 className="text-sm font-bold text-ink">
                    {order.kitchenId?.kitchenName}
                  </h3>
                  <p className="text-xs text-stone mt-0.5">
                    {order.menuSummary}
                  </p>
                </div>

                {order.deliveryStatus !== "Delivered" && (
                  <div className="px-3.5 py-2 rounded-xl bg-surface border border-brand/30 text-right">
                    <span className="text-[10px] font-bold uppercase text-stone flex items-center gap-1 justify-end">
                      <KeyRound className="w-3 h-3 text-brand" /> Handover OTP
                    </span>
                    <span className="font-mono text-lg font-extrabold text-brand tracking-widest">
                      {order.deliveryOtp}
                    </span>
                  </div>
                )}
              </div>

              {/* 5-Step Progress Bar */}
              <div className="grid grid-cols-5 gap-1.5">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          done ? "bg-fresh" : "bg-border-warm",
                        )}
                      />
                      <span
                        className={cn(
                          "text-[10px] font-semibold block truncate",
                          done ? "text-ink" : "text-stone",
                        )}
                      >
                        {step === "Out for Delivery" ? "On the way" : step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
