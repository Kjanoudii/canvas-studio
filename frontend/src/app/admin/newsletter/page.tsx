"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  PageHeader, Table, Td, Badge, Spinner, EmptyState, ErrorMsg,
} from "@/components/admin/ui";

interface Subscriber {
  id: number; email: string; isActive: boolean; subscribedAt: string;
}

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<Subscriber[]>("/api/newsletter/subscribers")
      .then(setSubscribers)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const active = subscribers.filter(s => s.isActive).length;

  if (loading) return <Spinner />;
  if (error) return <ErrorMsg message={error} />;

  return (
    <div>
      <PageHeader title="Newsletter Subscribers" />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-card border border-black/5 p-4">
          <p className="text-2xl font-normal text-accent">{subscribers.length}</p>
          <p className="text-xs text-gray-400 mt-1">Total</p>
        </div>
        <div className="bg-white rounded-card border border-black/5 p-4">
          <p className="text-2xl font-normal text-accent">{active}</p>
          <p className="text-xs text-gray-400 mt-1">Active</p>
        </div>
        <div className="bg-white rounded-card border border-black/5 p-4">
          <p className="text-2xl font-normal text-gray-400">{subscribers.length - active}</p>
          <p className="text-xs text-gray-400 mt-1">Unsubscribed</p>
        </div>
      </div>

      {subscribers.length === 0 ? <EmptyState message="No subscribers yet." /> : (
        <Table headers={["Email", "Status", "Subscribed"]}>
          {subscribers.map(s => (
            <tr key={s.id}>
              <Td>{s.email}</Td>
              <Td><Badge status={s.isActive ? "Active" : "Inactive"} /></Td>
              <Td>{new Date(s.subscribedAt).toLocaleDateString("en-GB")}</Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
