import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  Users,
  ChefHat,
  Clock,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Ban,
  ExternalLink,
  MapPin,
  Plus,
  X,
  Search,
} from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"kitchens" | "zones" | "users">(
    "kitchens",
  );
  const [kitchenFilter, setKitchenFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [rejectDrafts, setRejectDrafts] = useState<Record<string, string>>({});
  const [commissionDrafts, setCommissionDrafts] = useState<
    Record<string, number>
  >({});

  // New Service Zone State
  const [newCity, setNewCity] = useState("");
  const [newState, setNewState] = useState("");
  const [newCityPins, setNewCityPins] = useState("");
  const [zonePinInputs, setZonePinInputs] = useState<Record<string, string>>(
    {},
  );

  const { data: dashData } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => (await api.get("/admin/dashboard")).data,
  });

  const { data: kitchensData, isLoading: loadingKitchens } = useQuery({
    queryKey: ["admin-kitchens", kitchenFilter],
    queryFn: async () =>
      (await api.get("/admin/kitchens", { params: { status: kitchenFilter } }))
        .data,
  });

  const { data: zonesData } = useQuery({
    queryKey: ["admin-zones"],
    queryFn: async () => (await api.get("/admin/zones")).data,
    enabled: activeTab === "zones",
  });

  const { data: usersData } = useQuery({
    queryKey: ["admin-users", userSearch],
    queryFn: async () =>
      (await api.get("/admin/users", { params: { search: userSearch } })).data,
    enabled: activeTab === "users",
  });

  const verifyMutation = useMutation({
    mutationFn: async ({
      id,
      verificationStatus,
      rejectionReason,
      commissionRate,
    }: {
      id: string;
      verificationStatus: "approved" | "rejected" | "suspended";
      rejectionReason?: string;
      commissionRate?: number;
    }) =>
      (
        await api.patch(`/admin/kitchens/${id}/verify`, {
          verificationStatus,
          rejectionReason,
          commissionRate,
        })
      ).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-kitchens"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });

  const createZoneMutation = useMutation({
    mutationFn: async () => {
      const pinCodes = newCityPins
        .split(",")
        .map((p) => p.trim())
        .filter((p) => /^[1-9][0-9]{5}$/.test(p));
      return (
        await api.post("/admin/zones", {
          city: newCity,
          state: newState,
          pinCodes,
        })
      ).data;
    },
    onSuccess: () => {
      setNewCity("");
      setNewState("");
      setNewCityPins("");
      queryClient.invalidateQueries({ queryKey: ["admin-zones"] });
    },
  });

  const updateZonePinsMutation = useMutation({
    mutationFn: async ({ id, pinCodes }: { id: string; pinCodes: string[] }) =>
      (await api.patch(`/admin/zones/${id}/pin-codes`, { pinCodes })).data,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin-zones"] }),
  });

  const toggleUserMutation = useMutation({
    mutationFn: async (id: string) =>
      (await api.patch(`/admin/users/${id}/toggle-status`)).data,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const kpis = dashData?.kpis;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 pb-20">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink flex items-center gap-2.5">
          <ShieldCheck className="w-7 h-7 text-fresh" />
          Platform Governance Console
        </h1>
        <p className="text-sm text-stone mt-1">
          Verify FSSAI home kitchens, configure commission splits, and manage
          serviceable pin codes.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-surface border border-border-warm rounded-2xl p-5">
          <div className="flex items-center justify-between text-stone text-xs font-semibold uppercase mb-2">
            <span>Subscribers</span>
            <Users className="w-4 h-4 text-brand" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-ink">
            {kpis?.totalSubscribers ?? "—"}
          </div>
        </div>

        <div className="bg-surface border border-border-warm rounded-2xl p-5">
          <div className="flex items-center justify-between text-stone text-xs font-semibold uppercase mb-2">
            <span>Verified Kitchens</span>
            <ChefHat className="w-4 h-4 text-fresh" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-ink">
            {kpis?.approvedKitchens ?? "—"}
          </div>
        </div>

        <div className="bg-surface border border-border-warm rounded-2xl p-5">
          <div className="flex items-center justify-between text-stone text-xs font-semibold uppercase mb-2">
            <span>Pending FSSAI</span>
            <Clock className="w-4 h-4 text-jain" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-jain">
            {kpis?.pendingKitchens ?? "—"}
          </div>
        </div>

        <div className="bg-surface border border-border-warm rounded-2xl p-5">
          <div className="flex items-center justify-between text-stone text-xs font-semibold uppercase mb-2">
            <span>Platform Revenue</span>
            <IndianRupee className="w-4 h-4 text-fresh" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-ink">
            ₹{(kpis?.platformCommission ?? 0).toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border-warm mb-6">
        {[
          { id: "kitchens", label: "Kitchen FSSAI Verification" },
          { id: "zones", label: "Cities & Pin Codes" },
          { id: "users", label: "Users & Chefs" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer",
              activeTab === tab.id
                ? "border-brand text-brand"
                : "border-transparent text-stone hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: KITCHEN FSSAI VERIFICATION */}
      {activeTab === "kitchens" && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {["all", "pending", "approved", "rejected", "suspended"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setKitchenFilter(st)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition cursor-pointer",
                    kitchenFilter === st
                      ? "bg-ink text-white border-ink"
                      : "bg-surface text-stone border-border-warm hover:text-ink",
                  )}
                >
                  {st}
                </button>
              ),
            )}
          </div>

          {loadingKitchens ? (
            <div className="h-48 rounded-2xl bg-surface border border-border-warm animate-pulse" />
          ) : (
            <div className="space-y-4">
              {kitchensData?.kitchens?.map((k: any) => {
                const commission =
                  commissionDrafts[k._id] ?? k.commissionRate ?? 10;
                return (
                  <div
                    key={k._id}
                    className="bg-surface border border-border-warm rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full",
                            k.verificationStatus === "approved"
                              ? "bg-fresh-soft text-fresh"
                              : k.verificationStatus === "pending"
                                ? "bg-jain-soft text-jain"
                                : "bg-brand-soft text-brand-dark",
                          )}
                        >
                          {k.verificationStatus}
                        </span>
                        <span className="font-mono text-xs font-semibold text-ink bg-canvas px-2.5 py-0.5 rounded-md border border-border-warm">
                          FSSAI: {k.fssaiNumber}
                        </span>
                        <span className="text-xs text-stone">
                          Valid till{" "}
                          {new Date(k.fssaiExpiry).toLocaleDateString("en-IN")}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-ink">
                        {k.kitchenName}
                      </h3>
                      <p className="text-xs text-stone">
                        Chef: <strong>{k.providerId?.name}</strong> (
                        {k.providerId?.email} • {k.providerId?.phone}) • City:{" "}
                        <strong>{k.city}</strong>
                      </p>
                      <p className="text-xs text-stone">
                        Pin Codes:{" "}
                        <span className="font-mono">
                          {k.servicePinCodes.join(", ")}
                        </span>
                      </p>

                      {k.documents?.[0]?.url && (
                        <a
                          href={k.documents[0].url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline pt-1"
                        >
                          Inspect FSSAI Certificate{" "}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {/* Verification & Commission Controls */}
                    <div className="flex flex-col gap-3 min-w-[260px] pt-4 lg:pt-0 border-t lg:border-t-0 border-border-warm">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-stone">
                          Platform Commission (%):
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={commission}
                          onChange={(e) =>
                            setCommissionDrafts({
                              ...commissionDrafts,
                              [k._id]: Number(e.target.value),
                            })
                          }
                          className="w-20 px-2.5 py-1 rounded-lg border border-border-warm bg-canvas font-mono text-right"
                        />
                      </div>

                      <input
                        type="text"
                        placeholder="Rejection / suspension note (if rejecting)"
                        value={rejectDrafts[k._id] || ""}
                        onChange={(e) =>
                          setRejectDrafts({
                            ...rejectDrafts,
                            [k._id]: e.target.value,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-border-warm bg-canvas text-xs"
                      />

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            verifyMutation.mutate({
                              id: k._id,
                              verificationStatus: "approved",
                              commissionRate: commission,
                            })
                          }
                          className="py-2 px-2 rounded-xl bg-fresh hover:bg-fresh/90 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            verifyMutation.mutate({
                              id: k._id,
                              verificationStatus: "rejected",
                              rejectionReason:
                                rejectDrafts[k._id] ||
                                "Invalid or unclear FSSAI document.",
                            })
                          }
                          className="py-2 px-2 rounded-xl bg-brand-soft hover:bg-brand/20 text-brand-dark text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            verifyMutation.mutate({
                              id: k._id,
                              verificationStatus: "suspended",
                              rejectionReason:
                                rejectDrafts[k._id] ||
                                "Suspended pending hygiene review.",
                            })
                          }
                          className="py-2 px-2 rounded-xl border border-border-warm hover:bg-canvas text-stone text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" /> Suspend
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SERVICEABLE ZONES & PIN CODES */}
      {activeTab === "zones" && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createZoneMutation.mutate();
            }}
            className="bg-surface border border-border-warm rounded-2xl p-6 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold uppercase text-stone mb-1">
                City
              </label>
              <input
                required
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                placeholder="Vadodara"
                className="w-full px-3 py-2 rounded-xl border border-border-warm bg-canvas text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-stone mb-1">
                State
              </label>
              <input
                required
                value={newState}
                onChange={(e) => setNewState(e.target.value)}
                placeholder="Gujarat"
                className="w-full px-3 py-2 rounded-xl border border-border-warm bg-canvas text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-stone mb-1">
                Pin Codes (Comma-separated)
              </label>
              <input
                required
                value={newCityPins}
                onChange={(e) => setNewCityPins(e.target.value)}
                placeholder="390007, 390020"
                className="w-full px-3 py-2 rounded-xl border border-border-warm bg-canvas font-mono text-sm"
              />
            </div>
            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl bg-brand text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Pilot City
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {zonesData?.zones?.map((zone: any) => {
              const draftPin = zonePinInputs[zone._id] || "";
              return (
                <div
                  key={zone._id}
                  className="bg-surface border border-border-warm rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-ink flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-brand" />
                      {zone.city}, {zone.state}
                    </h3>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-fresh-soft text-fresh">
                      Active Zone
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {zone.pinCodes.map((pin: string) => (
                      <span
                        key={pin}
                        className="inline-flex items-center gap-1.5 font-mono text-xs px-2.5 py-1 rounded-lg bg-canvas border border-border-warm"
                      >
                        {pin}
                        {zone.pinCodes.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateZonePinsMutation.mutate({
                                id: zone._id,
                                pinCodes: zone.pinCodes.filter(
                                  (p: string) => p !== pin,
                                ),
                              })
                            }
                            className="text-stone hover:text-brand-dark cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={draftPin}
                      onChange={(e) =>
                        setZonePinInputs({
                          ...zonePinInputs,
                          [zone._id]: e.target.value.replace(/\D/g, ""),
                        })
                      }
                      placeholder="New 6-digit pin"
                      className="flex-1 px-3 py-1.5 rounded-xl border border-border-warm bg-canvas font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (/^[1-9][0-9]{5}$/.test(draftPin)) {
                          updateZonePinsMutation.mutate({
                            id: zone._id,
                            pinCodes: [...zone.pinCodes, draftPin],
                          });
                          setZonePinInputs({
                            ...zonePinInputs,
                            [zone._id]: "",
                          });
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-ink text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Pin
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: USER & CHEF MODERATION */}
      {activeTab === "users" && (
        <div className="bg-surface border border-border-warm rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-canvas border border-border-warm max-w-md">
            <Search className="w-4 h-4 text-stone" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users or chefs by name, email, phone..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-warm text-xs uppercase text-stone">
                  <th className="py-3 px-2">Name</th>
                  <th className="py-3 px-2">Contact</th>
                  <th className="py-3 px-2">Role</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {usersData?.users?.map((u: any) => (
                  <tr key={u._id}>
                    <td className="py-3 px-2 font-semibold text-ink">
                      {u.name}
                    </td>
                    <td className="py-3 px-2 text-xs text-stone">
                      {u.email} • <span className="font-mono">{u.phone}</span>
                    </td>
                    <td className="py-3 px-2">
                      <span className="text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full bg-canvas border border-border-warm">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={cn(
                          "text-xs font-semibold",
                          u.isActive ? "text-fresh" : "text-brand-dark",
                        )}
                      >
                        {u.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleUserMutation.mutate(u._id)}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border-warm hover:bg-canvas cursor-pointer"
                      >
                        {u.isActive ? "Suspend" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
