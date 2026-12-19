import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  RefreshCw,
  Sun,
  Moon,
  UtensilsCrossed,
  MapPin,
  ShieldAlert,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { api } from "../../lib/api";

type OrderStatus =
  | "Scheduled"
  | "Preparing"
  | "Packed"
  | "Out for Delivery"
  | "Delivered";

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  Scheduled: "Preparing",
  Preparing: "Packed",
  Packed: "Out for Delivery",
};

interface PrepOrder {
  _id: string;
  userId?: { name: string; phone: string };
  deliveryAddress?: { label: string; pinCode: string; line1: string };
  customNotes: string;
  deliveryStatus: OrderStatus;
  deliveryOtp: string;
}

interface PrepSummary {
  totalTiffins: number;
  noOnionGarlicCount: number;
  lessOilCount: number;
  mildSpiceCount: number;
}

export function DailyPrepPanel() {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [mealSlot, setMealSlot] = useState<"lunch" | "dinner">("lunch");
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [otpDrafts, setOtpDrafts] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery<{
    summary: PrepSummary;
    orders: PrepOrder[];
  }>({
    queryKey: ["daily-prep", date, mealSlot],
    queryFn: async () =>
      (await api.get("/providers/daily-prep", { params: { date, mealSlot } }))
        .data,
  });

  const generateMutation = useMutation({
    mutationFn: async () =>
      (await api.post("/providers/daily-prep/generate", { date, mealSlot }))
        .data,
    onSuccess: (res) => {
      setNotice({ type: "success", text: res.message });
      queryClient.invalidateQueries({
        queryKey: ["daily-prep", date, mealSlot],
      });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to generate today's prep batch.";
      setNotice({ type: "error", text: msg });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      orderId,
      status,
      deliveryOtp,
    }: {
      orderId: string;
      status: OrderStatus;
      deliveryOtp?: string;
    }) =>
      (
        await api.patch(`/providers/orders/${orderId}/status`, {
          status,
          deliveryOtp,
        })
      ).data,
    onSuccess: (res) => {
      setNotice({ type: "success", text: res.message });
      queryClient.invalidateQueries({
        queryKey: ["daily-prep", date, mealSlot],
      });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to update order status.";
      setNotice({ type: "error", text: msg });
    },
  });

  const summary = data?.summary;
  const orders = data?.orders || [];

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-surface border border-border-warm rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-border-warm bg-canvas text-sm font-mono"
          />
          <div className="flex bg-canvas border border-border-warm rounded-xl p-1">
            <button
              type="button"
              onClick={() => setMealSlot("lunch")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                mealSlot === "lunch" ? "bg-brand text-white" : "text-stone"
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Lunch
            </button>
            <button
              type="button"
              onClick={() => setMealSlot("dinner")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                mealSlot === "dinner" ? "bg-fresh text-white" : "text-stone"
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Dinner
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-ink/90 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${generateMutation.isPending ? "animate-spin" : ""}`}
          />
          Lock & Generate Today&apos;s Prep Batch
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold ${
            notice.type === "success"
              ? "bg-fresh-soft border-fresh/20 text-fresh"
              : "bg-brand-soft border-brand/20 text-brand-dark"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Prep Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface border border-border-warm rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-stone">
            Total Tiffins
          </span>
          <div className="font-mono text-2xl font-extrabold text-ink mt-1">
            {summary?.totalTiffins ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-border-warm rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-stone">
            No Onion / Garlic
          </span>
          <div className="font-mono text-2xl font-extrabold text-jain mt-1">
            {summary?.noOnionGarlicCount ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-border-warm rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-stone">
            Less Oil
          </span>
          <div className="font-mono text-2xl font-extrabold text-fresh mt-1">
            {summary?.lessOilCount ?? 0}
          </div>
        </div>
        <div className="bg-surface border border-border-warm rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-stone">
            Mild Spice
          </span>
          <div className="font-mono text-2xl font-extrabold text-brand mt-1">
            {summary?.mildSpiceCount ?? 0}
          </div>
        </div>
      </div>

      {/* Prep Sheet List */}
      <div className="bg-surface border border-border-warm rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-stone">
            Loading prep sheet...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <UtensilsCrossed className="w-8 h-8 text-stone/50 mx-auto" />
            <p className="text-sm font-bold text-ink">
              No orders locked for {date} ({mealSlot})
            </p>
            <p className="text-xs text-stone">
              Click &ldquo;Lock & Generate Today&apos;s Prep Batch&rdquo; above
              to compile active subscribers.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas border-b border-border-warm text-xs uppercase text-stone">
                <tr>
                  <th className="py-3 px-4">Subscriber</th>
                  <th className="py-3 px-4">Delivery Address</th>
                  <th className="py-3 px-4">Customizations</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action / OTP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {orders.map((order) => {
                  const nextStatus = NEXT_STATUS[order.deliveryStatus];
                  const otpValue = otpDrafts[order._id] || "";

                  return (
                    <tr key={order._id}>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink">
                          {order.userId?.name}
                        </div>
                        <div className="text-xs font-mono text-stone">
                          {order.userId?.phone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone">
                        <div className="inline-flex items-center gap-1 font-semibold text-ink">
                          <MapPin className="w-3 h-3 text-brand" />[
                          {order.deliveryAddress?.label}]{" "}
                          {order.deliveryAddress?.pinCode}
                        </div>
                        <div>{order.deliveryAddress?.line1}</div>
                      </td>
                      <td className="py-3 px-4">
                        {order.customNotes ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-jain-soft text-jain">
                            <ShieldAlert className="w-3 h-3" />
                            {order.customNotes}
                          </span>
                        ) : (
                          <span className="text-xs text-stone">Standard</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            order.deliveryStatus === "Delivered"
                              ? "bg-fresh-soft text-fresh"
                              : "bg-brand-soft text-brand-dark"
                          }`}
                        >
                          {order.deliveryStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {order.deliveryStatus === "Delivered" ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-fresh">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                          </span>
                        ) : order.deliveryStatus === "Out for Delivery" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={4}
                              placeholder="OTP"
                              value={otpValue}
                              onChange={(e) =>
                                setOtpDrafts({
                                  ...otpDrafts,
                                  [order._id]: e.target.value.replace(
                                    /\D/g,
                                    "",
                                  ),
                                })
                              }
                              className="w-16 px-2 py-1 rounded-lg border border-border-warm bg-canvas font-mono text-xs text-center"
                            />
                            <button
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({
                                  orderId: order._id,
                                  status: "Delivered",
                                  deliveryOtp: otpValue,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fresh text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              <KeyRound className="w-3 h-3" /> Deliver
                            </button>
                          </div>
                        ) : nextStatus ? (
                          <button
                            type="button"
                            disabled={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                orderId: order._id,
                                status: nextStatus,
                              })
                            }
                            className="px-3 py-1 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink/90 cursor-pointer disabled:opacity-60"
                          >
                            Mark {nextStatus}
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
