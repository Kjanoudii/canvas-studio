"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Spinner } from "@/components/admin/ui";

type ContactType = "private-events" | "corporate" | "inquiries" | "collaborate" | "other";

interface Thread {
  id: number; contactName: string; contactType: ContactType;
  lastMessage: string; timestamp: string; unreadCount: number;
}

interface Message {
  id: number; body: string; isAdmin: boolean; timestamp: string; attachments?: string[];
}

type FilterKey = "all" | ContactType;

const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
  { key: "all",         label: "All" },
  { key: "inquiries",   label: "Inquiries" },
  { key: "collaborate", label: "Contact" },
];

const TYPE_LABELS: Record<ContactType, string> = {
  "private-events": "Private event",
  "corporate":      "Corporate",
  "inquiries":      "Inquiry",
  "collaborate":    "Collaborate",
  "other":          "Other",
};

function initials(name: string) {
  return name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("");
}

function fmtTime(iso: string) {
  const d = new Date(iso), now = new Date(), diff = now.getTime() - d.getTime();
  if (diff < 60_000)      return "just now";
  if (diff < 3_600_000)   return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000)  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-GB", { month: "short", day: "numeric" });
}

function fmtMsgTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="w-9 h-9 rounded-full bg-sunken animate-pulse shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-sunken rounded-mark animate-pulse w-24" />
        <div className="h-2.5 bg-sunken rounded-mark animate-pulse w-40" />
      </div>
      <div className="h-2.5 bg-sunken rounded-mark animate-pulse w-8" />
    </div>
  );
}

export default function InboxPage() {
  const router = useRouter();

  const [threads, setThreads]       = useState<Thread[]>([]);
  const [threadsLoading, setTL]     = useState(true);
  const [filter, setFilter]         = useState<FilterKey>("all");
  const [search, setSearch]         = useState("");
  const [activeThread, setActive]   = useState<Thread | null>(null);
  const [messages, setMessages]     = useState<Message[]>([]);
  const [msgsLoading, setML]        = useState(false);
  const [replyText, setReplyText]   = useState("");
  const [sending, setSending]       = useState(false);
  const [archivedIds, setArchivedIds] = useState<Set<number>>(new Set());
  const [moreOpen, setMoreOpen]       = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const moreRef        = useRef<HTMLDivElement>(null);
  const replyRef       = useRef<HTMLTextAreaElement>(null);
  const fileRef        = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTL(true);
    api.get<Thread[]>("/api/inbox/threads")
      .then(setThreads)
      .catch(() => setThreads([]))
      .finally(() => setTL(false));
  }, []);

  useEffect(() => {
    if (!activeThread) return;
    setML(true); setMessages([]);
    api.get<Message[]>(`/api/inbox/threads/${activeThread.id}/messages`)
      .then(setMessages)
      .catch(() => setMessages([]))
      .finally(() => setML(false));
  }, [activeThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendReply() {
    if (!activeThread || !replyText.trim()) return;
    setSending(true);
    try {
      const msg = await api.post<Message>(`/api/inbox/threads/${activeThread.id}/messages`, { body: replyText.trim() });
      setMessages(prev => [...prev, msg]);
      setReplyText("");
    } catch { /* API may not be ready */ }
    finally { setSending(false); }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendReply();
  }

  useEffect(() => {
    function h(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  function archiveThread(id: number) {
    setArchivedIds(prev => new Set(prev).add(id));
    if (activeThread?.id === id) setActive(null);
  }

  function insertLink() {
    const url = window.prompt("Enter URL:");
    if (!url || !replyRef.current) return;
    const el = replyRef.current;
    const start = el.selectionStart ?? 0, end = el.selectionEnd ?? 0;
    const selected = replyText.slice(start, end);
    setReplyText(replyText.slice(0, start) + `[${selected || url}](${url})` + replyText.slice(end));
  }

  function handleAttachment(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setReplyText(prev => prev + (prev ? "\n" : "") + `[Attachment: ${file.name}]`);
    e.target.value = "";
  }

  const filtered = threads.filter(t => {
    if (archivedIds.has(t.id)) return false;
    if (filter !== "all" && t.contactType !== filter) return false;
    if (search && !t.contactName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const noThreadsAtAll = !threadsLoading && threads.length === 0;
  const apiUnavailable = noThreadsAtAll;

  return (
    <div className="flex h-screen overflow-hidden -mx-6 -mt-6 -mb-6 lg:-mx-8 lg:-mt-8 lg:-mb-8">

      {/* ── Left panel ── */}
      <div className="w-80 shrink-0 flex flex-col border-r border-black/5 bg-white">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/5">
          <h1 className="font-display font-normal text-gray-900 text-base">Inbox</h1>
          <button className="font-ui text-xs border border-black/10 rounded-tight px-2.5 py-1 text-brand hover:bg-sunken transition"
            onClick={() => setThreads(prev => prev.map(t => ({ ...t, unreadCount: 0 })))}>
            Mark all read
          </button>
        </div>

        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-olive-ui pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" strokeWidth={2} />
              <path d="M21 21l-4.35-4.35" strokeWidth={2} strokeLinecap="round" />
            </svg>
            <input type="search" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)}
              className="w-full bg-sunken rounded-tight pl-8 pr-3 py-2 text-sm font-ui text-gray-900 placeholder-olive-ui border-0 focus:outline-none focus:ring-2 focus:ring-accent/40 transition" />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 px-3 pb-2">
          {FILTER_CHIPS.map(c => (
            <button key={c.key} onClick={() => setFilter(c.key)}
              className={`font-ui text-xs rounded-pill px-3 py-1 whitespace-nowrap transition shrink-0 ${
                filter === c.key ? "bg-ink text-white" : "bg-sunken text-brand hover:bg-sunken/70"
              }`}>
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {threadsLoading ? (
            <><SkeletonRow /><SkeletonRow /><SkeletonRow /></>
          ) : noThreadsAtAll ? (
            <div className="px-4 py-10 text-center">
              <p className="font-ui text-sm text-olive-ui leading-relaxed">No messages yet.<br />Requests from your website form appear here.</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="font-ui text-sm text-olive-ui">No threads match your filter.</p>
            </div>
          ) : (
            filtered.map(t => (
              <button key={t.id} onClick={() => setActive(t)}
                className={`w-full flex items-start gap-3 px-4 py-3 text-left transition relative border-l-2 ${
                  activeThread?.id === t.id ? "bg-sunken/60 border-accent" : "border-transparent hover:bg-sunken/30"
                }`}>
                <div className="w-9 h-9 rounded-full bg-sunken flex items-center justify-center shrink-0 mt-0.5">
                  <span className="font-ui text-xs font-normal text-brand">{initials(t.contactName)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-1 mb-0.5">
                    <p className="font-ui font-normal text-sm text-gray-900 truncate">{t.contactName}</p>
                    <span className="font-ui text-xs text-olive-ui shrink-0">{fmtTime(t.timestamp)}</span>
                  </div>
                  <p className="font-ui text-xs text-olive-ui truncate">{t.lastMessage}</p>
                </div>
                {t.unreadCount > 0 && <span className="absolute right-4 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-accent" />}
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 flex flex-col bg-page min-w-0">
        {!activeThread ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-sunken flex items-center justify-center mx-auto mb-4">
                <svg width="22" height="22" fill="none" stroke="#9B9973" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
              </div>
              <p className="font-ui text-sm text-olive-ui">Select a conversation</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-black/5 shrink-0">
              <div className="flex items-center gap-3">
                <h2 className="font-display font-normal text-gray-900 text-base">{activeThread.contactName}</h2>
                <span className="font-ui text-xs bg-sunken text-brand rounded-pill px-2.5 py-1">
                  {TYPE_LABELS[activeThread.contactType] ?? activeThread.contactType}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => archiveThread(activeThread.id)}
                  className="font-ui text-xs border border-black/10 rounded-tight px-2.5 py-1 text-brand hover:bg-sunken transition">
                  Archive
                </button>
                <div ref={moreRef} className="relative">
                  <button onClick={() => setMoreOpen(o => !o)}
                    className="w-7 h-7 flex items-center justify-center rounded-tight text-olive-ui hover:bg-sunken transition">
                    <svg width="16" height="4" fill="currentColor" viewBox="0 0 16 4">
                      <circle cx="2" cy="2" r="1.5"/><circle cx="8" cy="2" r="1.5"/><circle cx="14" cy="2" r="1.5"/>
                    </svg>
                  </button>
                  {moreOpen && (
                    <div className="absolute right-0 top-full mt-1 bg-white border border-black/10 rounded-tight shadow-md z-20 w-44 py-1">
                      <button onClick={() => { setThreads(prev => prev.map(t => t.id === activeThread.id ? { ...t, unreadCount: 1 } : t)); setMoreOpen(false); }}
                        className="w-full text-left px-4 py-2 font-ui text-sm text-gray-800 hover:bg-sunken transition">
                        Mark as unread
                      </button>
                      <button onClick={() => { setThreads(prev => prev.filter(t => t.id !== activeThread.id)); setActive(null); setMoreOpen(false); }}
                        className="w-full text-left px-4 py-2 font-ui text-sm text-red-500 hover:bg-sunken transition">
                        Delete conversation
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {msgsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 rounded-full animate-spin border-accent border-t-transparent" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <p className="font-ui text-sm text-olive-ui">No messages yet.</p>
                </div>
              ) : (
                messages.map(msg => (
                  <div key={msg.id} className={`flex flex-col ${msg.isAdmin ? "items-end" : "items-start"}`}>
                    <div className={`max-w-md px-4 py-3 text-sm font-ui leading-relaxed ${
                      msg.isAdmin
                        ? "bg-ink text-white rounded-card rounded-tr-tight"
                        : "bg-white text-gray-800 rounded-card rounded-tl-tight shadow-sm"
                    }`}>
                      {msg.body}
                    </div>
                    <span className="font-ui text-xs text-olive-ui mt-1 px-1">{fmtMsgTime(msg.timestamp)}</span>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="bg-white border-t border-black/5 px-6 py-4 shrink-0">
              <div className="relative">
                <textarea ref={replyRef} rows={3} value={replyText} onChange={e => setReplyText(e.target.value)}
                  onKeyDown={handleKeyDown} disabled={apiUnavailable}
                  placeholder={apiUnavailable ? "Messaging unavailable — API not configured yet" : "Write a reply… (Ctrl+Enter to send)"}
                  className="w-full bg-sunken rounded-tight px-3 py-2.5 pr-20 text-sm font-ui text-gray-900 placeholder-olive-ui border-0 focus:outline-none focus:ring-2 focus:ring-accent/40 transition resize-none disabled:opacity-50" />
                <div className="absolute bottom-2 right-2 flex gap-1">
                  <button type="button" onClick={insertLink}
                    className="w-7 h-7 flex items-center justify-center rounded-mark text-olive-ui hover:bg-black/5 transition">
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
                    </svg>
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="w-7 h-7 flex items-center justify-center rounded-mark text-olive-ui hover:bg-black/5 transition">
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                    </svg>
                  </button>
                </div>
                <input ref={fileRef} type="file" className="hidden" onChange={handleAttachment} />
              </div>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <button onClick={() => router.push("/admin/promotions/new/discount-code")}
                  className="font-ui text-xs border border-black/10 rounded-tight px-3 py-1.5 text-brand hover:bg-sunken transition">
                  Create quote
                </button>
                <button onClick={() => archiveThread(activeThread.id)}
                  className="font-ui text-xs border border-black/10 rounded-tight px-3 py-1.5 text-brand hover:bg-sunken transition">
                  Archive
                </button>
                <div className="flex-1" />
                <button onClick={sendReply} disabled={sending || !replyText.trim() || apiUnavailable}
                  className="font-ui text-xs bg-ink text-white rounded-tight px-4 py-1.5 hover:opacity-90 transition disabled:opacity-40">
                  {sending ? "Sending…" : "Send"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
