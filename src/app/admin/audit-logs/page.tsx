"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatDate, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { AuditLogList } from "@/types";

export default function AdminAuditLogsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<AuditLogList | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ entityType: "", action: "", performedBy: "" });

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs({ ...filters, page, pageSize: 20 });
      setData(res);
    } catch { toast.error("Không thể tải audit logs"); }
    setLoading(false);
  };

  useEffect(() => { if (user?.role === "admin") load(); }, [page, user]);

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Audit Logs</h1>

      <div className="flex gap-3 mb-4 flex-wrap">
        <Input placeholder="Entity type" value={filters.entityType} onChange={(e) => setFilters({ ...filters, entityType: e.target.value })} className="w-40" />
        <Input placeholder="Action" value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} className="w-40" />
        <Input placeholder="Người thực hiện" value={filters.performedBy} onChange={(e) => setFilters({ ...filters, performedBy: e.target.value })} className="w-40" />
        <Button variant="outline" size="sm" onClick={() => { setPage(1); load(); }}>Lọc</Button>
      </div>

      {loading ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-12 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : !data || data.items.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Không có audit logs</p></Card>
      ) : (
        <div className="space-y-1">
          {data.items.map((log) => (
            <Card key={log.id}>
              <div className="flex items-center gap-3 text-sm">
                <span className="text-xs font-mono bg-surface-100 px-2 py-0.5 rounded">{log.action}</span>
                <span className="text-text-secondary">{log.entityType}</span>
                <span className="text-text-secondary truncate">{log.entityId?.slice(0, 8)}...</span>
                <span className="text-text-secondary ml-auto">{log.performedBy}</span>
                <span className="text-text-secondary text-xs">{formatDate(log.createdAt)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
          <span className="flex items-center text-sm text-text-secondary">Trang {page}/{data.totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Sau</Button>
        </div>
      )}
    </div>
  );
}
