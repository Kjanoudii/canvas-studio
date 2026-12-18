"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import {
  PageHeader, Button, Spinner, EmptyState, ErrorMsg, ConfirmDialog,
} from "@/components/admin/ui";
import { EditableDescription } from "@/components/admin/EditableDescription";
import { PhoneInput } from "@/components/PhoneInput";

type CustomerTab = "all" | "members" | "repeat" | "new" | "guests";
type MainTab = "customers" | "team";

interface User {
  id: number; name: string;
  email: string; phone?: string; role: string;
  bookingCount: number; orderCount: number;
  totalSpend?: number; giftCardBalance?: number;
  lastVisit?: string; tags?: string[]; createdAt: string;
}

function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("");
  return (
    <div className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center shrink-0">
      <span className="font-ui text-xs font-normal text-brand">{initials || "?"}</span>
    </div>
  );
}

function tagChipStyle(tag: string): { background: string; color: string } {
  const t = tag.toLowerCase();
  if (t === "member")    return { background: "#F6D2C2", color: "#B45E3D" };
  if (t === "repeat")    return { background: "#E8E8D4", color: "#5E5C3E" };
  if (t === "corporate") return { background: "#C8DEDC", color: "#3F6764" };
  if (t === "guest")     return { background: "#E9E2D4", color: "#9B9973" };
  return { background: "#E9E2D4", color: "#5E5C3E" };
}

function roleBadge(role: string) {
  const map: Record<string, { bg: string; color: string }> = {
    Admin:         { bg: "#1B1915", color: "#fff" },
    Owner:         { bg: "#1B1915", color: "#fff" },
    Employee:      { bg: "#E8E8D4", color: "#5E5C3E" },
    Manager:       { bg: "#F5E6E0", color: "#B45E3D" },
    FrontDesk:     { bg: "#FDF3DC", color: "#C98E14" },
    ShopAssistant: { bg: "#E0EFEE", color: "#3F6764" },
    ContentEditor: { bg: "#ECEBD8", color: "#5E5C3E" },
    Customer:      { bg: "#E9E2D4", color: "#9B9973" },
  };
  const s = map[role] ?? map.Customer;
  return (
    <span className="font-ui text-[10px] px-2 py-0.5 rounded-mark whitespace-nowrap"
      style={{ background: s.bg, color: s.color }}>
      {role}
    </span>
  );
}

const CUSTOMER_TABS: { key: CustomerTab; label: string }[] = [
  { key: "all",     label: "All" },
  { key: "members", label: "Members" },
  { key: "repeat",  label: "Repeat 4+" },
  { key: "new",     label: "New this month" },
  { key: "guests",  label: "Guests" },
];

interface AddUserModalProps {
  onClose: () => void;
  onCreated: (u: User) => void;
}

function AddUserModal({ onClose, onCreated }: AddUserModalProps) {
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [phone,    setPhone]    = useState("");
  const [role,     setRole]     = useState("Customer");
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");

  const ROLES = ["Customer", "Owner", "Manager", "FrontDesk", "ShopAssistant", "ContentEditor"];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Name, email, and password are required."); return;
    }
    setSaving(true); setError("");
    try {
      const user = await api.post<User>("/api/users", { name, email, password, phone: phone || null, role });
      onCreated(user);
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create user.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-card shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/5">
          <h2 className="font-ui text-base font-normal text-[#1B1915]">Add user</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {error && <p className="font-ui text-sm text-red-600">{error}</p>}
          <div>
            <label className="font-ui block text-xs font-normal text-olive-ui mb-1">Name</label>
            <input value={name} onChange={e => setName(e.target.value)}
              className="font-ui w-full border border-[#D5CDB8] rounded-sm px-3 py-2 text-sm text-[#1B1915] outline-none focus:border-[#1B1915] transition-colors"
              placeholder="Full name" />
          </div>
          <div>
            <label className="font-ui block text-xs font-normal text-olive-ui mb-1">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="font-ui w-full border border-[#D5CDB8] rounded-sm px-3 py-2 text-sm text-[#1B1915] outline-none focus:border-[#1B1915] transition-colors"
              placeholder="email@example.com" />
          </div>
          <div>
            <label className="font-ui block text-xs font-normal text-olive-ui mb-1">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="font-ui w-full border border-[#D5CDB8] rounded-sm px-3 py-2 text-sm text-[#1B1915] outline-none focus:border-[#1B1915] transition-colors"
              placeholder="Set a password" />
          </div>
          <PhoneInput label="Phone (optional)" value={phone} onChange={setPhone} />
          <div>
            <label className="font-ui block text-xs font-normal text-olive-ui mb-2">Role</label>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map(r => (
                <button key={r} type="button" onClick={() => setRole(r)}
                  className={`font-ui text-xs px-3 py-1.5 rounded-mark border transition text-center ${
                    role === r
                      ? "bg-[#1B1915] text-white border-[#1B1915]"
                      : "bg-white text-[#1B1915] border-[#D5CDB8] hover:border-[#1B1915]"
                  }`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create user"}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users,       setUsers]       = useState<User[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [search,      setSearch]      = useState("");
  const [debSearch,   setDebSearch]   = useState("");
  const [mainTab,     setMainTab]     = useState<MainTab>("customers");
  const [customerTab, setCustomerTab] = useState<CustomerTab>("all");
  const [showAdd,     setShowAdd]     = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<User | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    const qs = debSearch ? `?search=${encodeURIComponent(debSearch)}` : "";
    api.get<User[]>(`/api/users${qs}`)
      .then(setUsers)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [debSearch]);

  const now = new Date();

  function matchCustomerTab(c: User, tab: CustomerTab): boolean {
    switch (tab) {
      case "members": return (c.tags ?? []).some(t => t.toLowerCase() === "member");
      case "repeat":  return c.bookingCount >= 4;
      case "new": {
        const d = new Date(c.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      case "guests":  return c.role === "Guest";
      default: return true;
    }
  }

  const STAFF_ROLES = ["Admin", "Employee", "Owner", "Manager", "FrontDesk", "ShopAssistant", "ContentEditor"];
  const team      = users.filter(u => STAFF_ROLES.includes(u.role));
  const customers = users.filter(u => !STAFF_ROLES.includes(u.role));

  const filteredCustomers = customers.filter(c => matchCustomerTab(c, customerTab));

  async function deleteUser(u: User) {
    await api.del(`/api/users/${u.id}`);
    setUsers(prev => prev.filter(x => x.id !== u.id));
    setConfirmDelete(null);
  }

  if (error) return <ErrorMsg message={error} />;

  return (
    <div>
      {showAdd && (
        <AddUserModal
          onClose={() => setShowAdd(false)}
          onCreated={u => setUsers(prev => [u, ...prev])}
        />
      )}

      <PageHeader
        title="Users"
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => mainTab === "team" ? exportUsersCSV(team, "team") : exportUsersCSV(filteredCustomers, "customers")}>Export</Button>
            <Button onClick={() => setShowAdd(true)}>+ Add user</Button>
          </div>
        }
      />
      <EditableDescription
        pageKey="customers"
        section="page-description"
        defaultText="Everyone who booked, bought, or signed up — including team members."
        className="-mt-4 mb-6"
      />

      {/* Main tabs */}
      <div className="flex gap-6 border-b border-black/10 mb-6">
        {([["customers", "Customers"], ["team", "Team"]] as [MainTab, string][]).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setMainTab(key)}
            className={`font-ui text-sm pb-3 border-b-2 transition -mb-px ${
              mainTab === key
                ? "border-[#1B1915] text-[#1B1915] font-normal"
                : "border-transparent text-olive-ui hover:text-[#1B1915]"
            }`}>
            {label}
            <span className="ml-1.5 font-ui text-xs text-olive-ui">
              {key === "customers" ? customers.length : team.length}
            </span>
          </button>
        ))}
      </div>

      {/* ── CUSTOMERS TAB ── */}
      {mainTab === "customers" && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="flex gap-1 p-1 bg-sunken rounded-tight">
              {CUSTOMER_TABS.map(t => {
                const count = customers.filter(c => matchCustomerTab(c, t.key)).length;
                return (
                  <button key={t.key} type="button" onClick={() => setCustomerTab(t.key)}
                    className={`font-ui px-3 py-1.5 text-xs font-normal rounded-mark transition flex items-center gap-1.5 ${
                      customerTab === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                    }`}>
                    {t.label}
                    {!loading && (
                      <span className={`font-ui text-[10px] ${customerTab === t.key ? "text-gray-500" : "text-gray-400"}`}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <SearchInput value={search} onChange={setSearch} />
          </div>

          {loading ? <Spinner /> : filteredCustomers.length === 0 ? <EmptyState message="No customers found." /> : (
            <div className="bg-white rounded-card border border-black/5 overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[700px]">
                <thead>
                  <tr className="sticky top-0 bg-page border-b border-black/5">
                    {["Customer", "Bookings", "Orders", "Spent (KWD)", "Gift card", "Last visit", "Tags", ""].map(h => (
                      <th key={h} className="font-ui text-xs font-normal uppercase tracking-wide text-olive-ui text-left px-4 py-3 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map(c => {
                    const tags = c.tags ?? [];
                    const shownTags = tags.slice(0, 2);
                    const extra = tags.length - 2;
                    return (
                      <tr key={c.id} className="bg-white hover:bg-sunken/40 border-b border-black/5 last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.name} />
                            <div className="min-w-0">
                              <p className="font-ui text-sm font-normal text-gray-900 truncate">{c.name}</p>
                              <p className="font-ui text-xs text-olive-ui">{c.phone ?? c.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><span className="font-ui text-sm text-gray-700">{c.bookingCount}</span></td>
                        <td className="px-4 py-3"><span className="font-ui text-sm text-gray-700">{c.orderCount}</span></td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {c.totalSpend != null
                            ? <span className="font-ui text-sm text-gray-700">{c.totalSpend.toFixed(3)}</span>
                            : <span className="font-ui text-sm text-gray-400">—</span>}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {c.giftCardBalance != null
                            ? <span className="font-ui text-sm text-gray-700">{c.giftCardBalance.toFixed(3)}</span>
                            : <span className="font-ui text-sm text-gray-400">—</span>}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-ui text-xs text-gray-400">
                            {c.lastVisit
                              ? new Date(c.lastVisit).toLocaleDateString("en-GB")
                              : new Date(c.createdAt).toLocaleDateString("en-GB")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1">
                            {shownTags.map(tag => {
                              const { background, color } = tagChipStyle(tag);
                              return (
                                <span key={tag} className="font-ui text-xs px-2 py-0.5 rounded-mark whitespace-nowrap"
                                  style={{ background, color }}>{tag}</span>
                              );
                            })}
                            {extra > 0 && <span className="font-ui text-xs text-gray-400">+{extra}</span>}
                            {tags.length === 0 && <span className="font-ui text-xs text-gray-300">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Link href={`/admin/customers/${c.id}`}
                              className="font-ui text-xs font-normal text-accent hover:underline whitespace-nowrap">
                              View →
                            </Link>
                            <button type="button" onClick={() => setConfirmDelete(c)}
                              className="font-ui text-xs text-danger hover:underline whitespace-nowrap">
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ── TEAM TAB ── */}
      {mainTab === "team" && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <SearchInput value={search} onChange={setSearch} />
          </div>

          {loading ? <Spinner /> : team.length === 0 ? <EmptyState message="No team members found." /> : (
            <div className="bg-white rounded-card border border-black/5 overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-[500px]">
                <thead>
                  <tr className="sticky top-0 bg-page border-b border-black/5">
                    {["Member", "Role", "Email", "Phone", "Joined", ""].map(h => (
                      <th key={h} className="font-ui text-xs font-normal uppercase tracking-wide text-olive-ui text-left px-4 py-3 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {team.map(u => (
                    <tr key={u.id} className="bg-white hover:bg-sunken/40 border-b border-black/5 last:border-0">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={u.name} />
                          <span className="font-ui text-sm font-normal text-gray-900">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{roleBadge(u.role)}</td>
                      <td className="px-4 py-3"><span className="font-ui text-sm text-gray-600">{u.email}</span></td>
                      <td className="px-4 py-3"><span className="font-ui text-sm text-gray-400">{u.phone ?? "—"}</span></td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-ui text-xs text-gray-400">
                          {new Date(u.createdAt).toLocaleDateString("en-GB")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Link href={`/admin/customers/${u.id}`}
                            className="font-ui text-xs font-normal text-accent hover:underline whitespace-nowrap">
                            View →
                          </Link>
                          <button type="button" onClick={() => setConfirmDelete(u)}
                            className="font-ui text-xs text-danger hover:underline whitespace-nowrap">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Delete ${confirmDelete.name} (${confirmDelete.email})? This will also remove their bookings and waitlist entries.`}
          onConfirm={() => deleteUser(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map(r => r.map(esc).join(",")).join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportUsersCSV(users: User[], filename: string) {
  const headers = [
    "Name", "Email", "Phone", "Role",
    "Bookings", "Orders", "Spent (KWD)", "Gift card (KWD)",
    "Last visit", "Tags", "Joined",
  ];
  const rows = users.map(u => [
    u.name,
    u.email,
    u.phone ?? "",
    u.role,
    u.bookingCount,
    u.orderCount,
    u.totalSpend?.toFixed(3) ?? "",
    u.giftCardBalance?.toFixed(3) ?? "",
    u.lastVisit ? new Date(u.lastVisit).toLocaleDateString("en-GB") : "",
    (u.tags ?? []).join("; "),
    new Date(u.createdAt).toLocaleDateString("en-GB"),
  ]);
  downloadCSV(filename, headers, rows);
}

function SearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative max-w-xs flex-1">
      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
        fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="8" strokeWidth="2" />
        <path d="m21 21-4.35-4.35" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input type="search" placeholder="Name, phone or email" value={value}
        onChange={e => onChange(e.target.value)}
        className="font-ui w-full bg-sunken rounded-tight pl-8 pr-3 py-2 text-sm text-gray-900 placeholder-gray-400 border-0 focus:outline-none focus:ring-2 focus:ring-accent/40 transition" />
    </div>
  );
}
