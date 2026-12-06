// Online program leads from the website quiz (indiancalisthenicsschool.com/online-group-training).
// Shown to admin (Admin › Online Leads) and coaches (trainer tab "Leads").
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { supabase } from "@/lib/supabaseClient";
import { exportToExcel } from "@/lib/xlsxExport";
import { formatDate } from "@/lib/utils";
import { waLink } from "@/lib/renewals";

export interface OnlineLead {
  id: string;
  created_at: string;
  full_name: string;
  phone: string;
  city: string | null;
  persona: string | null;
  goal: string | null;
  fitness_level: string | null;
  preferred_time: string | null;
  days_per_week: string | null;
  health_note: string | null;
  plan_interest: string | null;
  status: LeadStatus;
  staff_notes: string | null;
}

type LeadStatus = "new" | "contacted" | "demo_booked" | "joined" | "not_interested";

const STATUSES: { value: LeadStatus; label: string; cls: string }[] = [
  { value: "new", label: "New", cls: "bg-orange-500/20 text-orange-300" },
  { value: "contacted", label: "Contacted", cls: "bg-sky-500/20 text-sky-300" },
  { value: "demo_booked", label: "Demo booked", cls: "bg-violet-500/20 text-violet-300" },
  { value: "joined", label: "Joined", cls: "bg-emerald-500/20 text-emerald-300" },
  { value: "not_interested", label: "Not interested", cls: "bg-white/10 text-white/50" },
];
const statusInfo = (s: LeadStatus) => STATUSES.find((x) => x.value === s) ?? STATUSES[0];

const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? "";

const welcomeText = (l: OnlineLead) =>
  `Hi ${firstName(l.full_name)}, thank you for your interest in the ICS 40-minute online bodyweight workout! ` +
  `Your first 3 sessions are free. ${l.preferred_time ? `We'll book you into the ${l.preferred_time.toLowerCase()} batch. ` : ""}` +
  `Which day would you like to start?`;

export function OnlineLeads({ canExport = false }: { canExport?: boolean }) {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<LeadStatus | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const { data: leads, isLoading, error } = useQuery({
    queryKey: ["online-leads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("online_leads")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as OnlineLead[];
    },
  });

  const update = useMutation({
    mutationFn: async (v: { id: string; status?: LeadStatus; staff_notes?: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      const { id, ...fields } = v;
      const { error } = await supabase
        .from("online_leads")
        .update({ ...fields, updated_at: new Date().toISOString(), updated_by: auth.user?.id ?? null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["online-leads"] }),
  });

  const all = leads ?? [];
  const shown = all.filter((l) => filter === "all" || l.status === filter);
  const count = (s: LeadStatus) => all.filter((l) => l.status === s).length;

  function handleExport() {
    exportToExcel("online-leads.xlsx", [
      {
        sheetName: "Online Leads",
        rows: shown.map((l) => ({
          Date: formatDate(l.created_at.slice(0, 10), "dd MMM yyyy"),
          Name: l.full_name,
          Phone: l.phone,
          City: l.city,
          "Who they are": l.persona,
          Goal: l.goal,
          "Fitness level": l.fitness_level,
          "Preferred time": l.preferred_time,
          "Days per week": l.days_per_week,
          "Health note": l.health_note,
          "Plan interest": l.plan_interest,
          Status: statusInfo(l.status).label,
          Notes: l.staff_notes,
        })),
      },
    ]);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl leading-none">Online Leads</h1>
          <p className="mt-1 text-sm text-white/50">From the website quiz for the online 40-minute workout.</p>
        </div>
        {canExport && (
          <button className="btn-secondary" onClick={handleExport} disabled={!shown.length}>
            Export to Excel
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          className={clsx("rounded-full px-3 py-1.5 text-sm font-semibold", filter === "all" ? "bg-white text-base-900" : "bg-base-700 text-white/70")}
          onClick={() => setFilter("all")}
        >
          All · {all.length}
        </button>
        {STATUSES.map((s) => (
          <button
            key={s.value}
            className={clsx("rounded-full px-3 py-1.5 text-sm font-semibold", filter === s.value ? "bg-white text-base-900" : "bg-base-700 text-white/70")}
            onClick={() => setFilter(s.value)}
          >
            {s.label} · {count(s.value)}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-white/50">Loading…</p>}
      {error && (
        <p className="card p-4 text-sm text-white/60">
          Couldn't load leads. If this is new, the database update (migration 0029) may not be applied yet.
        </p>
      )}
      {!isLoading && !error && !shown.length && <p className="card p-6 text-center text-white/50">No leads here yet.</p>}

      <div className="space-y-3">
        {shown.map((l) => {
          const st = statusInfo(l.status);
          const open = openId === l.id;
          const wa = waLink(l.phone, welcomeText(l));
          return (
            <div key={l.id} className="card p-4">
              <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpenId(open ? null : l.id)}>
                <div className="min-w-0">
                  <div className="truncate text-lg font-semibold">{l.full_name}</div>
                  <div className="text-sm text-white/50">
                    {[l.persona, l.goal].filter(Boolean).join(" · ") || "—"}
                  </div>
                  <div className="mt-1 text-xs text-white/40">
                    {formatDate(l.created_at.slice(0, 10), "dd MMM yyyy")}
                    {l.preferred_time ? ` · ${l.preferred_time}` : ""}
                    {l.plan_interest ? ` · ${l.plan_interest}` : ""}
                  </div>
                </div>
                <span className={clsx("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", st.cls)}>{st.label}</span>
              </button>

              {open && (
                <div className="mt-4 space-y-4 border-t border-white/5 pt-4">
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    {(
                      [
                        ["Phone", l.phone],
                        ["City", l.city],
                        ["Who they are", l.persona],
                        ["Goal", l.goal],
                        ["Fitness level", l.fitness_level],
                        ["Preferred time", l.preferred_time],
                        ["Days per week", l.days_per_week],
                        ["Plan interest", l.plan_interest],
                      ] as [string, string | null][]
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-xs uppercase tracking-wide text-white/40">{k}</dt>
                        <dd>{v || "—"}</dd>
                      </div>
                    ))}
                    <div className="col-span-2">
                      <dt className="text-xs uppercase tracking-wide text-white/40">Health / injury</dt>
                      <dd>{l.health_note || "None mentioned"}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    {wa && (
                      <a className="btn-primary" href={wa} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                    )}
                    <a className="btn-secondary" href={`tel:${l.phone}`}>
                      Call
                    </a>
                  </div>

                  <div>
                    <label className="label">Status</label>
                    <div className="flex flex-wrap gap-2">
                      {STATUSES.map((s) => (
                        <button
                          key={s.value}
                          disabled={update.isPending}
                          className={clsx(
                            "rounded-full px-3 py-1.5 text-xs font-semibold",
                            l.status === s.value ? s.cls + " ring-1 ring-white/30" : "bg-base-700 text-white/60",
                          )}
                          onClick={() => update.mutate({ id: l.id, status: s.value })}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <NotesBox
                    initial={l.staff_notes ?? ""}
                    saving={update.isPending}
                    onSave={(staff_notes) => update.mutate({ id: l.id, staff_notes })}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function NotesBox({ initial, saving, onSave }: { initial: string; saving: boolean; onSave: (v: string) => void }) {
  const [v, setV] = useState(initial);
  return (
    <div>
      <label className="label">Notes</label>
      <textarea className="input min-h-[72px]" maxLength={500} value={v} onChange={(e) => setV(e.target.value)} placeholder="e.g. Called, starting Monday evening" />
      {v !== initial && (
        <button className="btn-secondary mt-2" disabled={saving} onClick={() => onSave(v)}>
          Save note
        </button>
      )}
    </div>
  );
}
