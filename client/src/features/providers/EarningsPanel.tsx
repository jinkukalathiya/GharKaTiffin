import { useQuery } from "@tanstack/react-query";
import { IndianRupee, TrendingUp, Percent, Receipt } from "lucide-react";
import { api } from "../../lib/api";

interface EarningsTx {
  _id: string;
  amount: number;
  commissionAmount: number;
  providerNetAmount: number;
  createdAt: string;
  userId?: { name: string };
}

export function EarningsPanel() {
  const { data, isLoading } = useQuery<{
    summary: {
      grossSales: number;
      platformCommission: number;
      netEarnings: number;
      commissionRate: number;
    };
    transactions: EarningsTx[];
  }>({
    queryKey: ["provider-earnings"],
    queryFn: async () => (await api.get("/providers/earnings")).data,
  });

  if (isLoading) {
    return (
      <div className="h-48 rounded-2xl bg-surface border border-border-warm animate-pulse" />
    );
  }

  const summary = data?.summary;
  const transactions = data?.transactions || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border-warm rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-stone mb-2">
            <span>Gross Subscriptions</span>
            <TrendingUp className="w-4 h-4 text-brand" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-ink">
            ₹{(summary?.grossSales ?? 0).toLocaleString("en-IN")}
          </div>
        </div>

        <div className="bg-surface border border-border-warm rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-stone mb-2">
            <span>Platform Fee ({summary?.commissionRate ?? 10}%)</span>
            <Percent className="w-4 h-4 text-stone" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-stone">
            ₹{(summary?.platformCommission ?? 0).toLocaleString("en-IN")}
          </div>
        </div>

        <div className="bg-fresh-soft/60 border border-fresh/20 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-fresh mb-2">
            <span>Net Chef Payout</span>
            <IndianRupee className="w-4 h-4 text-fresh" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-fresh">
            ₹{(summary?.netEarnings ?? 0).toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="bg-surface border border-border-warm rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-warm flex items-center gap-2">
          <Receipt className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-bold text-ink">
            Recent Subscription Settlements
          </h3>
        </div>

        {transactions.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone">
            No captured subscription payments yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-canvas border-b border-border-warm text-xs uppercase text-stone">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Subscriber</th>
                  <th className="py-3 px-4 text-right">Gross</th>
                  <th className="py-3 px-4 text-right">Fee</th>
                  <th className="py-3 px-4 text-right">Net Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-3 px-4 font-mono text-xs text-stone">
                      {new Date(tx.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3 px-4 font-semibold text-ink">
                      {tx.userId?.name || "Subscriber"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">
                      ₹{tx.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-stone">
                      - ₹{tx.commissionAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-fresh">
                      ₹{tx.providerNetAmount.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
