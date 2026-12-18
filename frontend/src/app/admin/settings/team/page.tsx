"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import {
  Table, Td, Badge, Button, Modal, Field,
  inputCls, Spinner, EmptyState, ErrorMsg, useAsync,
} from "@/components/admin/ui";
import { getClientUser } from "@/lib/auth.client";

interface AuditEntry {
  id: number; actorName: string; action: string;
  targetName: string | null; details: string | null; createdAt: string;
}

interface Member {
  id: number; name: string; email: string; phone?: string;
  role: string; bookingCount: number; orderCount: number; createdAt: string;
}

type Tab = "members" | "roles" | "activity";

const ACTION_BADGE: Record<string, { label: string; cls: string }> = {
  login:              { label: "Login",            cls: "bg-sunken text-olive-ui" },
  user_created:       { label: "User added",        cls: "bg-[#E0EFEE] text-[#3F6764]" },
  role_changed:       { label: "Role changed",      cls: "bg-[#FDF3DC] text-[#C98E14]" },
  order_created:      { label: "POS order",         cls: "bg-[#F5E6E0] text-[#B45E3D]" },
  order_updated:      { label: "Order updated",     cls: "bg-[#ECEBD8] text-[#5E5C3E]" },
  order_deleted:      { label: "Order deleted",     cls: "bg-[#FDECEA] text-[#C0392B]" },
  product_created:    { label: "Product added",     cls: "bg-[#E8EAF6] text-[#3949AB]" },
  product_deleted:    { label: "Product removed",   cls: "bg-sunken text-olive-ui" },
  booking_confirmed:  { label: "Booking confirmed", cls: "bg-[#E0EFEE] text-[#3F6764]" },
  booking_cancelled:  { label: "Booking cancelled", cls: "bg-[#FDF3DC] text-[#C98E14]" },
  discount_created:   { label: "Promo created",     cls: "bg-[#F3E5F5] text-[#6B3FA0]" },
};

const ROLE_DEFS = [
  { name: "Owner",          color: "#1B1915", description: "Full access to all settings, billing, and team management.",            access: "Everything" },
  { name: "Admin",          color: "#6B3FA0", description: "Full operational access across all areas. Cannot modify owner-level settings.", access: "Everything" },
  { name: "Manager",        color: "#B45E3D", description: "Can manage all studio operations except billing and owner settings.",    access: "Studio & Sell" },
  { name: "Front desk",     color: "#C98E14", description: "Handles bookings, walk-ins, and customer messages.",                   access: "Bookings & Inbox" },
  { name: "Shop assistant", color: "#3F6764", description: "Manages shop orders, products, and inventory.",                        access: "Sell" },
  { name: "Content editor", color: "#5E5C3E", description: "Can edit website content, newsletters, and announcements.",            access: "Engage" },
];

function initials(name: string) {
  return name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("");
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
}

function roleDef(role: string) {
  const r = ROLE_DEFS.find(d => d.name.toLowerCase() === role.toLowerCase());
  return r ?? { name: role, color: "#9B9973", description: "", access: role };
}

function ShieldIcon({ color }: { color: string }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 3L4 7v8c0 5.3 4.3 10 10 11 5.7-1 10-5.7 10-11V7L14 3z" fill={color} opacity="0.15" />
      <path d="M14 3L4 7v8c0 5.3 4.3 10 10 11 5.7-1 10-5.7 10-11V7L14 3z" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export default function TeamPage() {
  const me      = getClientUser();
  const isAdmin = me ? ["Owner", "Admin", "Manager"].includes(me.role) : false;

  const [tab, setTab] = useState<Tab>("members");

  const { data: members, loading, error, reload } = useAsync<Member[]>(
    () => api.get<Member[]>("/api/users")
  );
  const { data: auditLogs, loading: auditLoading } = useAsync<AuditEntry[]>(
    () => api.get<AuditEntry[]>("/api/audit-log")
  );

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [roleChanging, setRoleChanging]     = useState(false);
  const [roleError, setRoleError]           = useState("");

  async function changeRole(id: number, role: string) {
    setRoleChanging(true); setRoleError("");
    try {
      await api.patch(`/api/users/${id}/role`, role);
      setSelectedMember(null); reload();
    } catch (e: unknown) {
      setRoleError(e instanceof Error ? e.message : "Failed to update role");
    } finally { setRoleChanging(false); }
  }

  const [inviteOpen,    setInviteOpen]    = useState(false);
  const [inviteName,    setInviteName]    = useState("");
  const [inviteEmail,   setInviteEmail]   = useState("");
  const [inviteRole,    setInviteRole]    = useState("Front desk");
  const [inviting,      setInviting]      = useState(false);
  const [inviteError,   setInviteError]   = useState("");
  const [inviteSuccess, setInviteSuccess] = useState(false);

  async function sendInvite() {
    if (!inviteEmail.trim() || !inviteName.trim()) return;
    setInviting(true); setInviteError(""); setInviteSuccess(false);
    try {
      await api.post("/api/team/invite", { name: inviteName.trim(), email: inviteEmail.trim(), role: inviteRole });
      setInviteSuccess(true);
      setTimeout(() => {
        setInviteOpen(false);
        setInviteName(""); setInviteEmail(""); setInviteRole("Front desk");
        setInviteSuccess(false);
      }, 1500);
    } catch (e: unknown) {
      setInviteError(e instanceof Error ? e.message : "Failed to send invite.");
    } finally { setInviting(false); }
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: "members",  label: "Members" },
    { key: "roles",    label: "Roles" },
    { key: "activity", label: "Activity log" },
  ];

  const teamMembers = (members ?? []).filter(m => m.role !== "Customer");

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <h1 className="font-display text-2xl font-normal text-gray-900">Team &amp; roles</h1>
        {isAdmin && (
          <button type="button" onClick={() => { setInviteName(""); setInviteEmail(""); setInviteRole("Front desk"); setInviteError(""); setInviteSuccess(false); setInviteOpen(true); }}
            className="font-ui text-sm bg-ink text-cream rounded-pill px-4 py-2 hover:opacity-90 transition flex items-center gap-2">
            <svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 2v8M2 6h8" />
            </svg>
            Invite
          </button>
        )}
      </div>

      <div className="flex gap-1 mb-6 border-b border-black/5">
        {TABS.map(t => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
            className={`font-ui px-4 py-2 text-sm font-normal transition border-b-2 -mb-px ${
              tab === t.key ? "border-accent text-accent" : "border-transparent text-olive-ui hover:text-gray-700"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "members" && (
        loading ? <Spinner /> :
        error   ? <ErrorMsg message={error} /> :
        teamMembers.length === 0 ? <EmptyState message="No team members found." /> : (
          <Table headers={["Member", "Role", "Access", "Status", "Joined", "Actions"]}>
            {teamMembers.map(m => {
              const def = roleDef(m.role);
              return (
                <tr key={m.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center shrink-0">
                        <span className="font-ui text-xs font-normal text-brand">{initials(m.name)}</span>
                      </div>
                      <div>
                        <p className="font-ui font-normal text-sm text-gray-900">{m.name}</p>
                        <p className="font-ui text-xs text-olive-ui">{m.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <span className="font-ui inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-pill text-xs font-normal"
                      style={{ backgroundColor: `${def.color}18`, color: def.color }}>
                      <ShieldIcon color={def.color} />
                      {def.name}
                    </span>
                  </Td>
                  <Td><span className="font-ui text-xs text-olive-ui">{def.access}</span></Td>
                  <Td><Badge status="Active" /></Td>
                  <Td><span className="font-ui text-xs text-olive-ui">{fmtDate(m.createdAt)}</span></Td>
                  <Td>
                    {isAdmin ? (
                      <button type="button"
                        onClick={() => { setSelectedMember(m); setRoleError(""); }}
                        className="w-7 h-7 flex items-center justify-center rounded-mark text-olive-ui hover:bg-sunken transition"
                        title="More options">
                        <svg width="16" height="4" fill="currentColor" viewBox="0 0 16 4">
                          <circle cx="2" cy="2" r="1.5"/><circle cx="8" cy="2" r="1.5"/><circle cx="14" cy="2" r="1.5"/>
                        </svg>
                      </button>
                    ) : <span className="text-xs text-olive-ui">—</span>}
                  </Td>
                </tr>
              );
            })}
          </Table>
        )
      )}

      {tab === "roles" && (
        <div className="flex gap-6 items-start">
          <div className="flex-1 min-w-0 bg-white rounded-card border border-black/5 shadow-sm divide-y divide-black/5">
            {ROLE_DEFS.map(r => (
              <div key={r.name} className="flex items-center gap-4 px-5 py-4">
                <ShieldIcon color={r.color} />
                <div className="flex-1 min-w-0">
                  <p className="font-ui text-sm font-normal text-gray-900">{r.name}</p>
                  <p className="font-ui text-xs text-olive-ui mt-0.5">{r.description}</p>
                </div>
                <span className="font-ui text-xs text-olive-ui shrink-0">{r.access}</span>
              </div>
            ))}
          </div>
          <div className="w-80 shrink-0 bg-white rounded-card border border-black/5 shadow-sm p-5">
            <p className="font-ui text-xs font-normal uppercase tracking-[0.1em] text-olive-ui mb-4">Role shields</p>
            <div className="grid grid-cols-2 gap-3">
              {ROLE_DEFS.map(r => (
                <div key={r.name} className="flex flex-col items-center gap-2 p-3 rounded-inner bg-sunken">
                  <ShieldIcon color={r.color} />
                  <span className="font-ui text-xs font-normal text-gray-900 text-center">{r.name}</span>
                </div>
              ))}
            </div>
            <p className="font-ui text-xs text-olive-ui mt-4 leading-relaxed">
              Each role controls what a team member can see and do in the admin. Assign roles when inviting or from the Members tab.
            </p>
          </div>
        </div>
      )}

      {tab === "activity" && (
        auditLoading ? <Spinner /> :
        !auditLogs?.length ? <EmptyState message="No activity recorded yet." /> : (
          <div className="bg-white rounded-card border border-black/5 shadow-sm divide-y divide-black/5">
            {auditLogs.map(entry => {
              const badge = ACTION_BADGE[entry.action] ?? { label: entry.action, cls: "bg-sunken text-olive-ui" };
              return (
                <div key={entry.id} className="flex items-start gap-4 px-5 py-3.5">
                  <span className={`mt-0.5 shrink-0 px-2 py-0.5 rounded-mark font-ui text-[10px] font-normal whitespace-nowrap ${badge.cls}`}>
                    {badge.label}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-ui text-sm text-gray-900">
                      <span className="font-normal">{entry.actorName}</span>
                      {entry.targetName && <> — <span className="text-olive-ui">{entry.targetName}</span></>}
                    </p>
                    {entry.details && <p className="font-ui text-xs text-olive-ui mt-0.5">{entry.details}</p>}
                  </div>
                  <span className="font-ui text-xs text-olive-ui shrink-0">
                    {new Date(entry.createdAt).toLocaleString("en-GB", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              );
            })}
          </div>
        )
      )}

      {selectedMember && (
        <Modal title={`Manage — ${selectedMember.name}`} onClose={() => setSelectedMember(null)}>
          <div className="space-y-3">
            <p className="font-ui text-xs text-olive-ui mb-4">{selectedMember.email}</p>
            <p className="font-ui text-[11px] font-normal uppercase tracking-[0.08em] text-brand mb-2">Change role</p>
            {ROLE_DEFS.map(r => (
              <button key={r.name} type="button" disabled={roleChanging}
                onClick={() => changeRole(selectedMember.id, r.name)}
                className={`w-full text-left px-4 py-2.5 rounded-tight border font-ui text-sm transition flex items-center gap-3 ${
                  roleDef(selectedMember.role).name === r.name
                    ? "bg-ink text-cream border-ink"
                    : "border-black/10 hover:bg-sunken text-gray-700"
                }`}>
                <ShieldIcon color={roleDef(selectedMember.role).name === r.name ? "#ffffff" : r.color} />
                {r.name}
                {roleDef(selectedMember.role).name === r.name && (
                  <span className="ml-auto text-cream/60 text-xs">current</span>
                )}
              </button>
            ))}
            {roleError && <ErrorMsg message={roleError} />}
          </div>
        </Modal>
      )}

      {inviteOpen && (
        <Modal title="Invite a team member" onClose={() => setInviteOpen(false)}>
          <p className="font-ui text-sm text-olive-ui -mt-2 mb-4">
            They get an email to set a password and turn on two-step login.
          </p>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Full name">
                <input className={inputCls} placeholder="Alex Chen"
                  value={inviteName} onChange={e => setInviteName(e.target.value)} />
              </Field>
              <Field label="Work email">
                <input type="email" className={inputCls} placeholder="alex@example.com"
                  value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
              </Field>
            </div>
            <div>
              <p className="font-ui text-sm font-normal text-gray-900 mb-2">Role</p>
              <div className="space-y-2">
                {ROLE_DEFS.map(r => (
                  <button key={r.name} type="button" onClick={() => setInviteRole(r.name)}
                    className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-inner border-2 transition-all ${
                      inviteRole === r.name
                        ? "border-accent bg-white shadow-sm"
                        : "border-transparent bg-sunken hover:border-black/10"
                    }`}>
                    <ShieldIcon color={inviteRole === r.name ? r.color : "#9B9973"} />
                    <div className="flex-1 min-w-0">
                      <p className="font-ui text-sm font-normal text-gray-900">{r.name}</p>
                      <p className="font-ui text-xs text-olive-ui">{r.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            {inviteError && <ErrorMsg message={inviteError} />}
            {inviteSuccess && (
              <div className="rounded-tight px-4 py-3 font-ui text-sm text-info border border-info/20 bg-info/5">
                Invite sent successfully!
              </div>
            )}
            <div className="flex justify-end gap-3 pt-1">
              <Button variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button>
              <button type="button" disabled={inviting || !inviteEmail.trim() || !inviteName.trim()} onClick={sendInvite}
                className="font-ui text-sm bg-ink text-cream rounded-pill px-5 py-2.5 hover:opacity-90 transition disabled:opacity-40 flex items-center gap-2">
                {inviting ? "Sending…" : "Send invite"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
