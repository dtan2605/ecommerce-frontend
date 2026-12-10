"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { formatPrice } from "@/lib/utils";
import toast from "react-hot-toast";
import type { AdminDashboard, AdminRevenueData } from "@/types";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [revenue, setRevenue] = useState<AdminRevenueData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user?.role !== "admin") return;
    async function load() {
      try {
        const [dash, rev] = await Promise.all([
          adminApi.getDashboard(),
          adminApi.getRevenue({ groupBy: "day" }),
        ]);
        setDashboard(dash);
        setRevenue(rev);
      } catch { toast.error("Không thể tải dữ liệu"); }
      setLoading(false);
    }
    load();
  }, [user]);

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  const stats = dashboard ? [
    { label: "Người dùng", value: dashboard.totalUsers, color: "bg-blue-50 text-blue-600" },
    { label: "Người bán", value: dashboard.totalSellers, color: "bg-purple-50 text-purple-600" },
    { label: "Đơn hàng", value: dashboard.totalOrders, color: "bg-green-50 text-green-600" },
    { label: "Doanh thu", value: formatPrice(dashboard.totalRevenue), color: "bg-amber-50 text-amber-600" },
    { label: "SP chờ duyệt", value: dashboard.pendingProducts, color: "bg-red-50 text-red-600" },
  ] : [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-24 bg-surface-200 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            {stats.map((s) => (
              <Card key={s.label} className="p-4">
                <p className="text-sm text-text-secondary mb-1">{s.label}</p>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </Card>
            ))}
          </div>

          {revenue.length > 0 && (
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Doanh thu gần đây</h3>
              <div className="space-y-2">
                {revenue.slice(0, 14).map((r) => (
                  <div key={r.date} className="flex items-center justify-between text-sm">
                    <span className="text-text-secondary">{new Date(r.date).toLocaleDateString("vi-VN")}</span>
                    <span className="font-medium">{formatPrice(r.revenue)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {dashboard?.recentOrders && dashboard.recentOrders.length > 0 && (
            <Card className="p-6 mt-6">
              <h3 className="font-semibold mb-4">Đơn hàng gần đây</h3>
              <div className="space-y-2">
                {dashboard.recentOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between text-sm py-1">
                    <span className="text-text-secondary">{o.orderCode}</span>
                    <span>{formatPrice(o.totalAmount)}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
