"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageHeader, Button, Spinner, ErrorMsg, EmptyState, Table, Td } from "@/components/admin/ui";

interface RevenueData {
  from: string; to: string;
  totalBookingRevenue: number; totalShopRevenue: number; totalWalkInRevenue: number; total: number;
  bookingRevenueByDay:  { date: string; amount: number }[];
  shopRevenueByDay:     { date: string; amount: number }[];
  walkInRevenueByDay:   { date: string; amount: number }[];
}

interface InstructorCommission {
  instructor: string; totalRevenue: number; totalCommission: number;
  workshops: { workshopId: number; title: string; commissionRate: number; totalRevenue: number; bookings: number; commission: number }[];
}

interface TopWorkshop { workshopId: number; title: string; bookings: number; revenue: number; }

const T = {
  accent:  "#B8721F",
  olive:   "#857D71",
  warning: "#C98E14",
  info:    "#3F6764",
  brand:   "#6B6250",
  sunken:  "#EDE8E0",
};

const TABS = ["Overview", "Workshops", "Shop", "Promotions", "Instructor commissions"] as const;
type Tab = typeof TABS[number];

function todayStr() { return new Date().toISOString().split("T")[0]; }
function monthStartStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}
function fmt(n: number) { return n.toFixed(3); }
function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

interface DayBar { date: string; workshops: number; shop: number; walkIns: number; }

function RevenueChart({ days }: { days: DayBar[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const maxVal = Math.max(...days.map(d => d.workshops + d.shop + d.walkIns), 1);
  if (days.length === 0) return <EmptyState message="No revenue data for this range." />;
  const bars = days.slice(-31);

  return (
    <div>
      <div className="flex gap-5 mb-4">
        {([["Workshops", T.accent], ["Shop", T.warning], ["Walk-ins", T.olive]] as const).map(([lbl, col]) => (
          <span key={lbl} className="font-ui flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-2.5 h-2.5 rounded-mark inline-block shrink-0" style={{ backgroundColor: col }} />
            {lbl}
          </span>
        ))}
      </div>
      <div className="relative">
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" style={{ bottom: "24px" }}>
          {[1, 0.75, 0.5, 0.25, 0].map(f => (
            <div key={f} className="flex items-center gap-2">
              <span className="font-ui text-[10px] text-gray-400 w-10 text-right shrink-0">{fmt(maxVal * f)}</span>
              <div className="flex-1 border-t border-dashed border-black/[0.06]" />
            </div>
          ))}
        </div>
        <div className="flex items-end gap-0.5 pl-14" style={{ height: "180px" }}>
          {bars.map((d, i) => {
            const total = d.workshops + d.shop + d.walkIns;
            const totalH = (total / maxVal) * 140;
            const wH  = total > 0 ? (d.workshops / total) * totalH : 0;
            const shH = total > 0 ? (d.shop      / total) * totalH : 0;
            const wiH = total > 0 ? (d.walkIns   / total) * totalH : 0;
            const isHovered = hover === i;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 relative"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                {isHovered && (
                  <div className="absolute bottom-full mb-2 z-10 bg-ink text-white rounded-tight px-3 py-2 text-xs font-ui whitespace-nowrap shadow-lg"
                    style={{ left: "50%", transform: "translateX(-50%)" }}>
                    <p className="font-normal mb-1">{shortDate(d.date)}</p>
                    {d.workshops > 0 && <p>Workshops: {fmt(d.workshops)} KWD</p>}
                    {d.shop > 0      && <p>Shop: {fmt(d.shop)} KWD</p>}
                    {d.walkIns > 0   && <p>Walk-ins: {fmt(d.walkIns)} KWD</p>}
                    <p className="border-t border-white/20 mt-1 pt-1 font-normal">Total: {fmt(total)} KWD</p>
                  </div>
                )}
                <div className="w-full flex flex-col-reverse rounded-tight overflow-hidden transition-opacity"
                  style={{ height: "140px", opacity: hover !== null && !isHovered ? 0.4 : 1 }}>
                  {total === 0
                    ? <div className="flex-1" style={{ backgroundColor: T.sunken, opacity: 0.5 }} />
                    : <>
                        <div style={{ height: `${wH}px`,  backgroundColor: T.accent }} />
                        <div style={{ height: `${shH}px`, backgroundColor: T.warning }} />
                        <div style={{ height: `${wiH}px`, backgroundColor: T.olive }} />
                      </>
                  }
                </div>
                {(bars.length <= 10 || i % Math.ceil(bars.length / 10) === 0) && (
                  <span className="font-ui text-[9px] text-gray-400 mt-1 whitespace-nowrap">{shortDate(d.date)}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SegmentedPillBar({ booking, shop, walkIn }: { booking: number; shop: number; walkIn: number }) {
  const grandTotal = booking + shop + walkIn;
  if (grandTotal === 0) return <EmptyState message="No revenue in this range." />;
  const segments = [
    { label: "Workshops",      value: booking, colorClass: "bg-accent"  },
    { label: "Private events", value: 0,        colorClass: "bg-info"   },
    { label: "Walk-ins",       value: walkIn,  colorClass: "bg-warning" },
    { label: "Shop",           value: shop,    colorClass: "bg-brand"   },
  ];
  return (
    <div>
      <div className="w-full h-3 rounded-pill overflow-hidden flex">
        {segments.map(s => {
          const pct = grandTotal > 0 ? (s.value / grandTotal) * 100 : 0;
          return pct > 0 ? <div key={s.label} className={`${s.colorClass} h-full`} style={{ flex: pct }} /> : null;
        })}
      </div>
      <div className="mt-4 space-y-2">
        {segments.map(s => {
          const pct = grandTotal > 0 ? (s.value / grandTotal) * 100 : 0;
          return (
            <div key={s.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${s.colorClass} shrink-0`} />
                <span className="font-ui text-xs text-gray-600">{s.label}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-ui text-xs text-gray-400">{pct.toFixed(0)}%</span>
                <span className="font-display text-sm font-normal text-gray-900">{fmt(s.value)} KWD</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatBlock({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="bg-white rounded-card p-5 border border-black/5">
      <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-3">{label}</p>
      <p className="font-display text-2xl font-normal" style={{ color: accent ?? "#1a1a0a" }}>{value}</p>
      <p className="font-ui text-xs text-gray-400 mt-0.5">KWD</p>
    </div>
  );
}

export default function ReportsPage() {
  const [from, setFrom]           = useState(monthStartStr());
  const [to, setTo]               = useState(todayStr());
  const [revenue, setRevenue]     = useState<RevenueData | null>(null);
  const [topWorkshops, setTopWorkshops] = useState<TopWorkshop[]>([]);
  const [commission, setCommission] = useState<InstructorCommission[]>([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [paidMap, setPaidMap]     = useState<Record<string, string>>({});

  function markPaid(key: string) {
    const dateStr = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    setPaidMap(m => ({ ...m, [key]: dateStr }));
  }

  async function downloadCsv() {
    try {
      const blob = await api.getBlob(`/api/reports/revenue/csv?from=${from}&to=${to}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `report-${from}-to-${to}.csv`;
      a.click(); URL.revokeObjectURL(url);
    } catch { alert("Failed to download report."); }
  }

  function load() {
    setLoading(true); setError("");
    Promise.all([
      api.get<RevenueData>(`/api/reports/revenue?from=${from}&to=${to}`),
      api.get<TopWorkshop[]>("/api/reports/workshops/top"),
      api.get<InstructorCommission[]>(`/api/reports/instructor-commission?from=${from}&to=${to}`),
    ])
      .then(([rev, top, comm]) => { setRevenue(rev); setTopWorkshops(top); setCommission(comm); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  const chartDays: DayBar[] = (() => {
    if (!revenue) return [];
    const map: Record<string, DayBar> = {};
    for (const d of revenue.bookingRevenueByDay)  { map[d.date] = { date: d.date, workshops: d.amount, shop: 0, walkIns: 0 }; }
    for (const d of revenue.shopRevenueByDay)     { map[d.date] = { ...(map[d.date] ?? { date: d.date, workshops: 0, walkIns: 0 }), shop: d.amount }; }
    for (const d of revenue.walkInRevenueByDay)   { map[d.date] = { ...(map[d.date] ?? { date: d.date, workshops: 0, shop: 0 }), walkIns: d.amount }; }
    return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
  })();

  const TopWorkshopList = () => topWorkshops.length === 0 ? <EmptyState message="No workshop data." /> : (
    <div className="space-y-3">
      {topWorkshops.map((w, i) => {
        const maxRev = topWorkshops[0].revenue;
        const pct = maxRev > 0 ? (w.revenue / maxRev) * 100 : 0;
        return (
          <div key={w.workshopId} className="flex items-center gap-4">
            <span className="font-ui text-xs w-5 tabular-nums text-center shrink-0" style={{ color: T.olive }}>{i + 1}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <p className="font-ui text-sm font-normal text-gray-900 truncate">{w.title}</p>
                <div className="flex items-center gap-3 shrink-0 ml-3">
                  <span className="font-ui text-xs text-gray-400">{w.bookings} booking{w.bookings !== 1 ? "s" : ""}</span>
                  <span className="font-display text-sm font-normal text-gray-900">{fmt(w.revenue)} KWD</span>
                </div>
              </div>
              <div className="h-1.5 rounded-pill overflow-hidden" style={{ backgroundColor: T.sunken }}>
                <div className="h-full rounded-pill transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: T.accent }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const CommissionTable = () => commission.length > 0 ? (
    <div className="bg-white rounded-card border border-black/5 overflow-hidden">
      <div className="px-6 py-4 border-b border-black/5">
        <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui">Instructor commissions</p>
      </div>
      <Table headers={["Instructor", "Workshop", "Bookings", "Revenue", "Rate", "Commission", "Owed (KWD)", "Mark paid"]}>
        {commission.map(inst =>
          inst.workshops.map((w, i) => {
            const rowKey = `${inst.instructor}-${w.workshopId}`;
            return (
              <tr key={rowKey}>
                <Td>
                  {i === 0 ? (
                    <div>
                      <p className="font-normal text-gray-900">{inst.instructor}</p>
                      {inst.workshops.length > 1 && (
                        <p className="font-ui text-xs text-gray-400 mt-0.5">Total: {fmt(inst.totalCommission)} KWD</p>
                      )}
                    </div>
                  ) : <span className="text-gray-300">↳</span>}
                </Td>
                <Td>{w.title}</Td>
                <Td>{w.bookings}</Td>
                <Td>{fmt(w.totalRevenue)} KWD</Td>
                <Td>
                  <span className="font-ui text-xs font-normal bg-sunken text-brand px-2 py-0.5 rounded-pill">{w.commissionRate}%</span>
                </Td>
                <Td><span className="font-display font-normal" style={{ color: T.info }}>{fmt(w.commission)} KWD</span></Td>
                <Td><span className="font-display font-normal text-gray-900">{fmt(paidMap[rowKey] ? 0 : w.commission)} KWD</span></Td>
                <Td>
                  {paidMap[rowKey] ? (
                    <span className="font-ui text-xs text-olive-ui">Paid {paidMap[rowKey]}</span>
                  ) : (
                    <button type="button" onClick={() => markPaid(rowKey)}
                      className="bg-ink text-white rounded-pill text-xs px-3 py-1 hover:bg-ink/80 transition-colors whitespace-nowrap">
                      Mark paid
                    </button>
                  )}
                </Td>
              </tr>
            );
          })
        )}
      </Table>
    </div>
  ) : <EmptyState message="No commission data for this range." />;

  return (
    <div>
      <PageHeader title="Reports" action={
        <div className="flex items-center gap-2 flex-wrap">
          <input type="date" value={from} onChange={e => setFrom(e.target.value)}
            className="font-ui bg-sunken rounded-tight px-3 py-2 text-sm text-gray-900 border-0 focus:outline-none focus:ring-2 focus:ring-accent/40" />
          <span className="font-ui text-sm text-gray-400">to</span>
          <input type="date" value={to} onChange={e => setTo(e.target.value)}
            className="font-ui bg-sunken rounded-tight px-3 py-2 text-sm text-gray-900 border-0 focus:outline-none focus:ring-2 focus:ring-accent/40" />
          <Button size="sm" onClick={load}>Apply</Button>
          <Button size="sm" variant="secondary" onClick={downloadCsv}>Export CSV</Button>
        </div>
      } />

      <div className="flex gap-0 mb-6 border-b border-black/5 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} type="button" onClick={() => setActiveTab(t)}
            className={`font-ui text-sm px-4 py-2.5 -mb-px border-b-2 transition-colors whitespace-nowrap ${
              activeTab === t ? "border-accent text-accent font-normal" : "border-transparent text-gray-500 hover:text-gray-900"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {error && <ErrorMsg message={error} />}
      {loading ? <Spinner /> : revenue && (
        <div className="space-y-6">
          {activeTab === "Overview" && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBlock label="Total revenue"   value={fmt(revenue.total)}                accent={T.accent} />
                <StatBlock label="Online"          value={fmt(revenue.totalBookingRevenue)} />
                <StatBlock label="Walk-in and POS" value={fmt(revenue.totalWalkInRevenue)} />
                <StatBlock label="Shop"            value={fmt(revenue.totalShopRevenue)} />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-card p-6 border border-black/5">
                  <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-5">Revenue by day</p>
                  <RevenueChart days={chartDays} />
                </div>
                <div className="bg-white rounded-card p-6 border border-black/5">
                  <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-5">Source breakdown</p>
                  <SegmentedPillBar booking={revenue.totalBookingRevenue} shop={revenue.totalShopRevenue} walkIn={revenue.totalWalkInRevenue} />
                </div>
              </div>
              <div className="bg-white rounded-card p-6 border border-black/5">
                <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-5">Top workshops</p>
                <TopWorkshopList />
              </div>
              <CommissionTable />
            </>
          )}

          {activeTab === "Workshops" && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <StatBlock label="Online" value={fmt(revenue.totalBookingRevenue)} accent={T.accent} />
              </div>
              <div className="bg-white rounded-card p-6 border border-black/5">
                <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-5">Revenue by day</p>
                <RevenueChart days={chartDays} />
              </div>
              <div className="bg-white rounded-card p-6 border border-black/5">
                <p className="font-ui text-[10px] font-normal uppercase tracking-[0.1em] text-olive-ui mb-5">Top workshops</p>
                <TopWorkshopList />
              </div>
            </>
          )}

          {activeTab === "Shop" && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBlock label="Shop revenue"    value={fmt(revenue.totalShopRevenue)} accent={T.accent} />
                <StatBlock label="Walk-in and POS" value={fmt(revenue.totalWalkInRevenue)} />
              </div>
              <EmptyState message="Detailed shop analytics coming soon." />
            </>
          )}

          {activeTab === "Promotions" && <EmptyState message="Promotions analytics coming soon." />}
          {activeTab === "Instructor commissions" && <CommissionTable />}
        </div>
      )}
    </div>
  );
}
