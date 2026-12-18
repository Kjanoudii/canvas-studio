"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import {
  PageHeader, Table, Td, Badge, Button, Modal, Field,
  inputCls, textareaCls, Spinner, EmptyState, ErrorMsg, useAsync,
} from "@/components/admin/ui";

type Tab = "private-events" | "corporate" | "products";

interface PrivateEvent {
  id: number; contactName: string; contactEmail: string; contactPhone: string;
  eventType: string; preferredDate: string; guestCount: number;
  activityPreference?: string; additionalRequirements?: string;
  status: string; totalAmount?: number; createdAt: string;
}
interface CorporateInquiry {
  id: number; contactName: string; contactEmail: string; contactPhone: string;
  companyName: string; serviceType: string; eventDate?: string;
  location?: string; budgetRange?: string; additionalNotes?: string;
  status: string; adminNotes?: string; createdAt: string;
}
interface ProductInquiry {
  id: number; customerName: string; customerEmail: string; customerPhone: string;
  productName: string; productId?: number; message: string;
  status: string; adminReply?: string; repliedAt?: string; createdAt: string;
}

const PE_STATUSES    = ["", "Pending", "Approved", "Rejected", "Paid", "Completed", "Cancelled"];
const CORP_STATUSES  = ["", "New", "InReview", "Quoted", "Accepted", "Rejected", "Completed"];
const PROD_STATUSES  = ["", "New", "Replied", "Closed"];

function StatusDropdown({
  value, onChange, options,
}: {
  value: string; onChange: (v: string) => void; options: string[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onOut(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onOut);
    return () => document.removeEventListener("mousedown", onOut);
  }, []);
  return (
    <div ref={ref} className="relative min-w-[130px]">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-2 font-ui text-sm text-ink bg-sunken rounded-tight px-3 py-2 border-2 border-transparent hover:border-black/8 transition-colors focus:outline-none focus:border-accent/60">
        <span>{value || "All"}</span>
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          className={`transition-transform shrink-0 ${open ? "rotate-180" : ""}`}>
          <path d="M2 4.5l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-30 bg-white border border-black/[0.07] rounded-card shadow-lg py-1 min-w-full">
          {options.map(s => (
            <button key={s || "__all"} type="button"
              onClick={() => { onChange(s); setOpen(false); }}
              className={`w-full text-left font-ui text-sm px-3 py-2 transition-colors ${
                value === s ? "text-accent bg-accent/5 font-normal" : "text-ink hover:bg-sunken"
              }`}>
              {s || "All"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function InquiriesPage() {
  const [tab, setTab]           = useState<Tab>("private-events");
  const [peStatus, setPeStatus] = useState("Pending");
  const [corpStatus, setCorpStatus] = useState("New");
  const [prodStatus, setProdStatus] = useState("New");

  const { data: peList,   loading: peLoading,   error: peError,   reload: peReload   } =
    useAsync<PrivateEvent[]>(()     => api.get(`/api/private-events${peStatus ? `?status=${peStatus}` : ""}`),   [peStatus]);
  const { data: corpList, loading: corpLoading, error: corpError, reload: corpReload } =
    useAsync<CorporateInquiry[]>(()  => api.get(`/api/corporate-inquiries${corpStatus ? `?status=${corpStatus}` : ""}`), [corpStatus]);
  const { data: prodList, loading: prodLoading, error: prodError, reload: prodReload } =
    useAsync<ProductInquiry[]>(()   => api.get(`/api/product-inquiries${prodStatus ? `?status=${prodStatus}` : ""}`),   [prodStatus]);

  const [peModal,   setPeModal]   = useState<"detail" | "approve" | "reject" | null>(null);
  const [selectedPe, setSelectedPe] = useState<PrivateEvent | null>(null);
  const [approveAmount, setApproveAmount] = useState("");
  const [rejectNotes,   setRejectNotes]   = useState("");

  const [corpModal,   setCorpModal]   = useState<"detail" | "reply" | null>(null);
  const [selectedCorp, setSelectedCorp] = useState<CorporateInquiry | null>(null);
  const [corpReply,       setCorpReply]       = useState("");
  const [corpReplyStatus, setCorpReplyStatus] = useState("InReview");

  const [prodModal,    setProdModal]    = useState<"detail" | "reply" | null>(null);
  const [selectedProd, setSelectedProd] = useState<ProductInquiry | null>(null);
  const [prodReply,       setProdReply]       = useState("");
  const [prodReplyStatus, setProdReplyStatus] = useState("Replied");

  const [saving,    setSaving]    = useState(false);
  const [formError, setFormError] = useState("");

  async function approvePe() {
    if (!selectedPe || !approveAmount) return;
    setSaving(true); setFormError("");
    try {
      await api.patch(`/api/private-events/${selectedPe.id}/approve`, Number(approveAmount));
      setPeModal(null); peReload();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function rejectPe() {
    if (!selectedPe) return;
    setSaving(true); setFormError("");
    try {
      await api.patch(`/api/private-events/${selectedPe.id}/reject`, { adminNotes: rejectNotes, totalAmount: null, status: "Rejected" });
      setPeModal(null); peReload();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function replyCorp() {
    if (!selectedCorp) return;
    setSaving(true); setFormError("");
    try {
      await api.put(`/api/corporate-inquiries/${selectedCorp.id}`, { adminNotes: corpReply, status: corpReplyStatus });
      setCorpModal(null); corpReload();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  async function replyProd() {
    if (!selectedProd) return;
    setSaving(true); setFormError("");
    try {
      await api.patch(`/api/product-inquiries/${selectedProd.id}/reply`, { adminReply: prodReply, status: prodReplyStatus });
      setProdModal(null); prodReload();
    } catch (e: unknown) { setFormError(e instanceof Error ? e.message : "Failed"); }
    finally { setSaving(false); }
  }

  const TABS: { key: Tab; label: string; count?: number }[] = [
    { key: "private-events", label: "Private Events",    count: peList?.filter(e => e.status === "Pending").length },
    { key: "corporate",      label: "Corporate",         count: corpList?.filter(e => e.status === "New").length },
    { key: "products",       label: "Product Inquiries", count: prodList?.filter(e => e.status === "New").length },
  ];

  return (
    <div>
      <PageHeader title="Inquiries" action={
        <div className="flex gap-2">
          {tab === "private-events" && <StatusDropdown value={peStatus}   onChange={setPeStatus}   options={PE_STATUSES} />}
          {tab === "corporate"      && <StatusDropdown value={corpStatus} onChange={setCorpStatus} options={CORP_STATUSES} />}
          {tab === "products"       && <StatusDropdown value={prodStatus} onChange={setProdStatus} options={PROD_STATUSES} />}
        </div>
      } />

      <div className="flex gap-1 mb-6 border-b border-black/5">
        {TABS.map(t => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
            className={`font-ui px-4 py-2 text-sm font-normal transition border-b-2 -mb-px flex items-center gap-2 ${
              tab === t.key
                ? "border-accent text-accent"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}>
            {t.label}
            {!!t.count && (
              <span className="bg-accent text-white text-xs rounded-pill px-1.5 py-0.5 leading-none">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "private-events" && (
        peLoading ? <Spinner /> : peError ? <ErrorMsg message={peError} /> :
        !peList?.length ? <EmptyState message="No private event inquiries." /> : (
          <Table headers={["Contact", "Event Type", "Date", "Guests", "Status", "Actions"]}>
            {peList.map(ev => (
              <tr key={ev.id}>
                <Td><p className="font-normal">{ev.contactName}</p><p className="text-xs text-gray-400">{ev.contactEmail}</p></Td>
                <Td>{ev.eventType}</Td>
                <Td>{new Date(ev.preferredDate).toLocaleDateString("en-GB")}</Td>
                <Td>{ev.guestCount}</Td>
                <Td><Badge status={ev.status} /></Td>
                <Td>
                  <div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => { setSelectedPe(ev); setFormError(""); setPeModal("detail"); }}>View</Button>
                    {ev.status === "Pending" && <>
                      <Button size="sm" onClick={() => { setSelectedPe(ev); setApproveAmount(""); setFormError(""); setPeModal("approve"); }}>Approve</Button>
                      <Button size="sm" variant="danger" onClick={() => { setSelectedPe(ev); setRejectNotes(""); setFormError(""); setPeModal("reject"); }}>Reject</Button>
                    </>}
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )
      )}

      {tab === "corporate" && (
        corpLoading ? <Spinner /> : corpError ? <ErrorMsg message={corpError} /> :
        !corpList?.length ? <EmptyState message="No corporate inquiries." /> : (
          <Table headers={["Contact", "Company", "Service", "Date", "Budget", "Status", "Actions"]}>
            {corpList.map(c => (
              <tr key={c.id}>
                <Td><p className="font-normal">{c.contactName}</p><p className="text-xs text-gray-400">{c.contactEmail}</p></Td>
                <Td>{c.companyName}</Td>
                <Td>{c.serviceType}</Td>
                <Td>{c.eventDate ? new Date(c.eventDate).toLocaleDateString("en-GB") : "—"}</Td>
                <Td>{c.budgetRange ?? "—"}</Td>
                <Td><Badge status={c.status} /></Td>
                <Td>
                  <div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => { setSelectedCorp(c); setCorpModal("detail"); }}>View</Button>
                    <Button size="sm" onClick={() => { setSelectedCorp(c); setCorpReply(c.adminNotes ?? ""); setCorpReplyStatus(c.status === "New" ? "InReview" : c.status); setFormError(""); setCorpModal("reply"); }}>Reply</Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )
      )}

      {tab === "products" && (
        prodLoading ? <Spinner /> : prodError ? <ErrorMsg message={prodError} /> :
        !prodList?.length ? <EmptyState message="No product inquiries." /> : (
          <Table headers={["Customer", "Product", "Message", "Status", "Actions"]}>
            {prodList.map(p => (
              <tr key={p.id}>
                <Td><p className="font-normal">{p.customerName}</p><p className="text-xs text-gray-400">{p.customerEmail}</p></Td>
                <Td>{p.productName}</Td>
                <Td><p className="text-sm text-gray-600 max-w-xs truncate">{p.message}</p></Td>
                <Td><Badge status={p.status} /></Td>
                <Td>
                  <div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => { setSelectedProd(p); setProdModal("detail"); }}>View</Button>
                    {p.status !== "Closed" && (
                      <Button size="sm" onClick={() => { setSelectedProd(p); setProdReply(p.adminReply ?? ""); setProdReplyStatus("Replied"); setFormError(""); setProdModal("reply"); }}>Reply</Button>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )
      )}

      {peModal === "detail" && selectedPe && (
        <Modal title="Event Details" onClose={() => setPeModal(null)}>
          <div className="space-y-3 text-sm">
            {[
              ["Contact",      selectedPe.contactName],
              ["Email",        selectedPe.contactEmail],
              ["Phone",        selectedPe.contactPhone],
              ["Event Type",   selectedPe.eventType],
              ["Date",         new Date(selectedPe.preferredDate).toLocaleDateString("en-GB")],
              ["Guests",       String(selectedPe.guestCount)],
              ["Activity",     selectedPe.activityPreference ?? "—"],
              ["Requirements", selectedPe.additionalRequirements ?? "—"],
              ["Amount",       selectedPe.totalAmount ? `${selectedPe.totalAmount.toFixed(3)} KWD` : "—"],
            ].map(([l, v]) => (
              <div key={l} className="flex gap-3">
                <span className="text-gray-500 w-32 shrink-0">{l}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {peModal === "approve" && selectedPe && (
        <Modal title="Approve Event" onClose={() => setPeModal(null)}>
          <div className="space-y-4">
            <p className="font-ui text-sm text-gray-600">Set the quoted amount for <strong>{selectedPe.contactName}</strong>'s event.</p>
            <Field label="Total Amount (KWD)">
              <input type="number" step="0.001" className={inputCls} value={approveAmount}
                onChange={e => setApproveAmount(e.target.value)} />
            </Field>
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPeModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={approvePe}>{saving ? "Saving…" : "Approve & Notify"}</Button>
            </div>
          </div>
        </Modal>
      )}
      {peModal === "reject" && selectedPe && (
        <Modal title="Reject Request" onClose={() => setPeModal(null)}>
          <div className="space-y-4">
            <Field label="Reason (optional)">
              <textarea rows={3} className={textareaCls} value={rejectNotes}
                onChange={e => setRejectNotes(e.target.value)} />
            </Field>
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPeModal(null)}>Cancel</Button>
              <Button variant="danger" disabled={saving} onClick={rejectPe}>{saving ? "Saving…" : "Reject & Notify"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {corpModal === "detail" && selectedCorp && (
        <Modal title="Corporate Inquiry" onClose={() => setCorpModal(null)}>
          <div className="space-y-3 text-sm">
            {[
              ["Contact",    selectedCorp.contactName],
              ["Email",      selectedCorp.contactEmail],
              ["Phone",      selectedCorp.contactPhone],
              ["Company",    selectedCorp.companyName],
              ["Service",    selectedCorp.serviceType],
              ["Date",       selectedCorp.eventDate ? new Date(selectedCorp.eventDate).toLocaleDateString("en-GB") : "—"],
              ["Location",   selectedCorp.location ?? "—"],
              ["Budget",     selectedCorp.budgetRange ?? "—"],
              ["Notes",      selectedCorp.additionalNotes ?? "—"],
              ["Admin Notes", selectedCorp.adminNotes ?? "—"],
            ].map(([l, v]) => (
              <div key={l} className="flex gap-3">
                <span className="text-gray-500 w-32 shrink-0">{l}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {corpModal === "reply" && selectedCorp && (
        <Modal title="Reply to Corporate Inquiry" onClose={() => setCorpModal(null)}>
          <div className="space-y-4">
            <p className="font-ui text-sm text-gray-500">
              <strong>{selectedCorp.contactName}</strong> — {selectedCorp.companyName}
            </p>
            <Field label="Notes / Reply">
              <textarea rows={4} className={textareaCls} value={corpReply}
                onChange={e => setCorpReply(e.target.value)} />
            </Field>
            <Field label="Status">
              <StatusDropdown value={corpReplyStatus} onChange={setCorpReplyStatus}
                options={CORP_STATUSES.filter(Boolean)} />
            </Field>
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setCorpModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={replyCorp}>{saving ? "Saving…" : "Save"}</Button>
            </div>
          </div>
        </Modal>
      )}

      {prodModal === "detail" && selectedProd && (
        <Modal title="Product Inquiry" onClose={() => setProdModal(null)}>
          <div className="space-y-3 text-sm">
            {[
              ["Customer", selectedProd.customerName],
              ["Email",    selectedProd.customerEmail],
              ["Phone",    selectedProd.customerPhone],
              ["Product",  selectedProd.productName],
              ["Message",  selectedProd.message],
              ["Reply",    selectedProd.adminReply ?? "—"],
            ].map(([l, v]) => (
              <div key={l} className="flex gap-3">
                <span className="text-gray-500 w-24 shrink-0">{l}</span>
                <span>{v}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {prodModal === "reply" && selectedProd && (
        <Modal title="Reply to Inquiry" onClose={() => setProdModal(null)}>
          <div className="space-y-4">
            <div className="bg-sunken rounded-tight px-4 py-3 text-sm text-gray-700">
              <p className="font-normal mb-1">{selectedProd.productName}</p>
              <p className="text-gray-500">{selectedProd.message}</p>
            </div>
            <Field label="Your Reply">
              <textarea rows={4} className={textareaCls} value={prodReply}
                onChange={e => setProdReply(e.target.value)} />
            </Field>
            <Field label="Status">
              <StatusDropdown value={prodReplyStatus} onChange={setProdReplyStatus}
                options={PROD_STATUSES.filter(Boolean)} />
            </Field>
            {formError && <ErrorMsg message={formError} />}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setProdModal(null)}>Cancel</Button>
              <Button disabled={saving} onClick={replyProd}>{saving ? "Saving…" : "Save Reply"}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
