export default function AdminDashboard() {
  return (
    <div>
      <h1 className="font-display text-3xl mb-8">Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Bookings today", value: "—" },
          { label: "Orders today", value: "—" },
          { label: "Revenue this month", value: "—" },
          { label: "Active workshops", value: "—" },
        ].map((s) => (
          <div key={s.label} className="bg-[var(--color-surface)] border border-[var(--color-border)] p-5 rounded">
            <p className="text-xs text-[var(--color-text-muted)] mb-1">{s.label}</p>
            <p className="font-display text-2xl">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
