"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Spinner, ErrorMsg } from "@/components/admin/ui";

type Action = "view" | "create" | "edit" | "delete" | "export";

interface Permission {
  area: string;
  view: boolean; create: boolean; edit: boolean; delete: boolean; export: boolean;
}

interface SensitiveActions {
  seeRevenue: boolean; issueRefunds: boolean; giveDiscounts: boolean;
  overrideCapacity: boolean; ownSessionsOnly: boolean;
}

interface RoleMember {
  id: number; name: string; email: string; since?: string; note?: string;
}

interface AuditEntry { id: number; description: string; date: string; }

interface RoleData {
  id: number; name: string; description: string;
  permissions: Permission[]; sensitiveActions: SensitiveActions;
  members: RoleMember[]; auditLog: AuditEntry[];
}

const AREAS = [
  {
    section: "Studio",
    areas: ["Overview", "Calendar", "Workshops and sessions", "Walk-ins", "Private events", "Bookings"],
  },
  {
    section: "Sell",
    areas: ["Products", "Orders", "Inventory", "Promotions", "Customers"],
  },
  {
    section: "Engage",
    areas: ["Inbox", "Website", "Newsletter", "Reports"],
  },
  {
    section: "Settings",
    areas: ["Studio settings", "Team and roles", "Payments"],
  },
];

const ACTIONS: { key: Action; label: string }[] = [
  { key: "view",   label: "View"   },
  { key: "create", label: "Create" },
  { key: "edit",   label: "Edit"   },
  { key: "delete", label: "Delete" },
  { key: "export", label: "Export" },
];

const ALL_AREAS = AREAS.flatMap(g => g.areas);

function defaultPermissions(): Permission[] {
  return ALL_AREAS.map(area => ({
    area, view: false, create: false, edit: false, delete: false, export: false,
  }));
}

function defaultSensitiveActions(): SensitiveActions {
  return { seeRevenue: false, issueRefunds: false, giveDiscounts: false, overrideCapacity: false, ownSessionsOnly: false };
}

function defaultRole(): RoleData {
  return { id: 0, name: "", description: "", permissions: defaultPermissions(), sensitiveActions: defaultSensitiveActions(), members: [], auditLog: [] };
}

function initials(name: string) {
  return name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("");
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
  } catch { return iso; }
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-card border border-black/5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

const inputCls =
  "w-full bg-sunken rounded-inner px-3.5 py-3 font-ui text-sm text-ink outline-none focus:ring-2 focus:ring-accent/40 transition placeholder-black/30";

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-10 shrink-0 cursor-pointer rounded-pill transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${checked ? "bg-accent" : "bg-black/15"}`}>
      <span className={`inline-block h-5 w-5 rounded-pill bg-white shadow-sm transition-transform duration-200 self-center ${checked ? "translate-x-[18px]" : "translate-x-[2px]"}`} />
    </button>
  );
}

function Checkbox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)}
      className={`w-5 h-5 rounded-mark border-2 flex items-center justify-center shrink-0 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${
        checked ? "bg-accent border-accent" : "bg-white border-black/20 hover:border-accent/50"
      }`}>
      {checked && (
        <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
          <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}

function AddMemberModal({ onClose, onAdd }: { onClose: () => void; onAdd: (member: RoleMember) => void }) {
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState("");

  async function handleAdd() {
    if (!email.trim()) return;
    setAdding(true); setErr("");
    try {
      const mockMember: RoleMember = { id: Date.now(), name: email.split("@")[0], email: email.trim(), since: new Date().toISOString() };
      onAdd(mockMember); onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not find user");
    } finally { setAdding(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-card shadow-2xl w-full max-w-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/5">
          <h2 className="font-display font-normal text-gray-900 text-base">Add person to role</h2>
          <button type="button" onClick={onClose}
            className="text-black/30 hover:text-black/60 transition w-7 h-7 flex items-center justify-center rounded-full hover:bg-black/5">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M1 1l12 12M13 1L1 13" />
            </svg>
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="space-y-1.5">
            <label className="font-ui block text-[11px] font-normal uppercase tracking-[0.08em] text-accent">Email address</label>
            <input type="email" className={inputCls} placeholder="team@example.com"
              value={email} onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAdd()} autoFocus />
          </div>
          {err && <ErrorMsg message={err} />}
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="font-ui text-sm border border-black/10 rounded-tight px-4 py-2 text-ink hover:bg-sunken transition">
              Cancel
            </button>
            <button type="button" disabled={adding || !email.trim()} onClick={handleAdd}
              className="font-ui text-sm bg-ink text-cream rounded-tight px-4 py-2 hover:opacity-90 transition disabled:opacity-40">
              {adding ? "Adding…" : "Add person"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RoleEditPage() {
  const params  = useParams<{ id: string }>();
  const router  = useRouter();
  const roleId  = params.id;

  const [role,      setRole]      = useState<RoleData>(defaultRole());
  const [loading,   setLoading]   = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving,    setSaving]    = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);

  useEffect(() => {
    setLoading(true); setLoadError("");
    setTimeout(() => {
      setRole(prev => ({ ...prev, id: Number(roleId) || 0 }));
      setLoading(false);
    }, 0);
  }, [roleId]);

  function setPermission(area: string, action: Action, value: boolean) {
    setRole(prev => ({
      ...prev,
      permissions: prev.permissions.map(p => {
        if (p.area !== area) return p;
        const updated = { ...p, [action]: value };
        if (action !== "view" && value) updated.view = true;
        if (action === "view" && !value) {
          updated.create = false; updated.edit = false; updated.delete = false; updated.export = false;
        }
        return updated;
      }),
    }));
  }

  function getPermission(area: string): Permission {
    return role.permissions.find(p => p.area === area) ??
      { area, view: false, create: false, edit: false, delete: false, export: false };
  }

  async function handleSave() {
    setSaving(true); setSaveError(""); setSaveSuccess(false);
    try {
      await new Promise(r => setTimeout(r, 600));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Failed to save role");
    } finally { setSaving(false); }
  }

  async function handleDuplicate() {
    setDuplicating(true);
    try {
      await new Promise(r => setTimeout(r, 400));
      alert(`Would create a duplicate: "${role.name || "Untitled"} (copy)"`);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "Failed to duplicate role");
    } finally { setDuplicating(false); }
  }

  function removeMember(id: number) {
    setRole(prev => ({ ...prev, members: prev.members.filter(m => m.id !== id) }));
  }

  if (loading)   return <Spinner />;
  if (loadError) return <ErrorMsg message={loadError} />;

  return (
    <div className="min-h-screen">
      <div className="flex flex-col gap-3 mb-7">
        <nav className="flex items-center gap-1.5 font-ui text-xs text-black/40">
          <Link href="/admin/settings" className="hover:text-ink transition">Settings</Link>
          <span>/</span>
          <Link href="/admin/settings/team" className="hover:text-ink transition">Team &amp; roles</Link>
          <span>/</span>
          <span className="text-ink font-normal">{role.name || "New role"}</span>
        </nav>
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-[32px] font-normal text-ink leading-tight truncate">
            {role.name || "Untitled role"}
          </h1>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={handleDuplicate} disabled={duplicating || saving}
              className="font-ui text-sm border border-black/10 rounded-tight px-4 py-2 text-ink hover:bg-sunken transition disabled:opacity-50 flex items-center gap-2">
              {duplicating
                ? <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-pill animate-spin" />
                : <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="4" width="8" height="8" rx="1.5" /><path d="M2 10V2h8" />
                  </svg>
              }
              Duplicate role
            </button>
            <button type="button" onClick={handleSave} disabled={saving || duplicating}
              className="font-ui text-sm bg-ink text-cream rounded-tight px-4 py-2 hover:opacity-90 transition disabled:opacity-50 flex items-center gap-2">
              {saving
                ? <span className="w-3.5 h-3.5 border-2 border-cream/40 border-t-cream rounded-pill animate-spin" />
                : saveSuccess
                  ? <svg width="14" height="11" viewBox="0 0 14 11" fill="none"><path d="M1 5.5l4 4 8-8" stroke="#F7F3EA" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  : null
              }
              {saving ? "Saving…" : saveSuccess ? "Saved" : "Save role"}
            </button>
          </div>
        </div>
        {saveError && <ErrorMsg message={saveError} />}
      </div>

      <div className="flex gap-5 items-start">
        <div className="flex-1 min-w-0 flex flex-col gap-5">
          <Card className="p-5">
            <p className="font-display font-normal text-[18px] text-ink mb-4">Role info</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-ui block text-[11px] font-normal uppercase tracking-[0.08em] text-accent">Role name</label>
                <input className={inputCls} placeholder="e.g. Front desk"
                  value={role.name} onChange={e => setRole(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <label className="font-ui block text-[11px] font-normal uppercase tracking-[0.08em] text-accent">Description</label>
                <input className={inputCls} placeholder="What does this role do?"
                  value={role.description} onChange={e => setRole(prev => ({ ...prev, description: e.target.value }))} />
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-black/5">
              <div className="flex-1 min-w-0">
                <p className="font-display font-normal text-[18px] text-ink">What this role can do</p>
                <p className="font-ui text-xs text-black/40 mt-1">Tick an action per area. View is included automatically.</p>
              </div>
            </div>

            <div className="flex items-center px-5 py-2.5 border-b border-black/5 bg-sunken/60">
              <div className="flex-1 min-w-0">
                <span className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-black/40">Area</span>
              </div>
              {ACTIONS.map(a => (
                <div key={a.key} className="w-[78px] flex justify-center shrink-0">
                  <span className="font-ui text-[11px] font-normal uppercase tracking-[0.06em] text-black/40">{a.label}</span>
                </div>
              ))}
            </div>

            <div className="divide-y divide-black/5">
              {AREAS.map(group => (
                <div key={group.section}>
                  <div className="px-5 py-2 bg-sunken/40">
                    <span className="font-ui text-[11px] font-normal uppercase tracking-[0.1em] text-black/35">{group.section}</span>
                  </div>
                  {group.areas.map(area => {
                    const perm = getPermission(area);
                    return (
                      <div key={area} className="flex items-center px-5 py-3 hover:bg-sunken/30 transition-colors">
                        <div className="flex-1 min-w-0">
                          <span className="font-ui text-sm text-ink">{area}</span>
                        </div>
                        {ACTIONS.map(a => (
                          <div key={a.key} className="w-[78px] flex justify-center shrink-0">
                            <Checkbox checked={perm[a.key]} onChange={v => setPermission(area, a.key, v)} />
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="w-[340px] shrink-0 flex flex-col gap-5">
          <Card className="p-5">
            <p className="font-display font-normal text-[18px] text-ink mb-4">Sensitive actions</p>
            <div className="space-y-0 divide-y divide-black/5">
              {[
                { key: "seeRevenue",       label: "See revenue numbers",    desc: "Totals on Overview and in bookings" },
                { key: "issueRefunds",     label: "Issue refunds",          desc: "Needs a reason, logged with the booking" },
                { key: "giveDiscounts",    label: "Give manual discounts",  desc: "Up to 10% at the desk" },
                { key: "overrideCapacity", label: "Override capacity",      desc: "Add a seat to a full session" },
                { key: "ownSessionsOnly",  label: "Only their own sessions", desc: "For instructors" },
              ].map((item, i, arr) => (
                <div key={item.key}
                  className={`flex items-start justify-between gap-3 py-3 ${i === 0 ? "first:pt-0" : ""} ${i === arr.length - 1 ? "last:pb-0" : ""}`}>
                  <div className="flex-1 min-w-0">
                    <p className="font-ui text-sm font-normal text-ink">{item.label}</p>
                    <p className="font-ui text-xs text-black/40 mt-0.5">{item.desc}</p>
                  </div>
                  <Toggle
                    checked={role.sensitiveActions[item.key as keyof SensitiveActions]}
                    onChange={v => setRole(prev => ({ ...prev, sensitiveActions: { ...prev.sensitiveActions, [item.key]: v } }))}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="font-display font-normal text-[18px] text-ink">People with this role</p>
              <button type="button" onClick={() => setAddMemberOpen(true)}
                className="font-ui text-xs border border-black/10 rounded-tight px-3 py-1.5 text-ink hover:bg-sunken transition flex items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M6 2v8M2 6h8" />
                </svg>
                Add
              </button>
            </div>
            {role.members.length === 0 ? (
              <p className="font-ui text-xs text-black/30 text-center py-4">No members yet</p>
            ) : (
              <div className="space-y-2">
                {role.members.map(member => (
                  <div key={member.id} className="flex items-center gap-3 group">
                    <div className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center shrink-0">
                      <span className="font-ui text-xs font-normal text-accent">{initials(member.name)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-ui text-sm font-normal text-ink truncate">{member.name}</p>
                      <p className="font-ui text-xs text-black/40 truncate">
                        {member.since ? `Since ${fmtDate(member.since)}` : member.note ?? member.email}
                      </p>
                    </div>
                    <button type="button" onClick={() => removeMember(member.id)} title="Remove from role"
                      className="w-6 h-6 flex items-center justify-center rounded-mark text-black/25 hover:text-danger hover:bg-danger/5 transition opacity-0 group-hover:opacity-100">
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M1 1l8 8M9 1L1 9" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <p className="font-display font-normal text-[18px] text-ink mb-4">Recent changes</p>
            {role.auditLog.length === 0 ? (
              <p className="font-ui text-xs text-black/30 text-center py-4">No recent changes</p>
            ) : (
              <div className="space-y-3">
                {role.auditLog.map(entry => (
                  <div key={entry.id} className="flex flex-col gap-0.5">
                    <p className="font-ui text-sm text-ink leading-snug">{entry.description}</p>
                    <p className="font-ui text-xs text-black/35">{fmtDate(entry.date)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {addMemberOpen && (
        <AddMemberModal
          onClose={() => setAddMemberOpen(false)}
          onAdd={member => setRole(prev => ({ ...prev, members: [...prev.members, member] }))}
        />
      )}
    </div>
  );
}
