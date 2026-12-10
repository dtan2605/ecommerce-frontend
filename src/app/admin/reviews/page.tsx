"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi, reviewApi } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import type { Review, ReviewListResult } from "@/types";

export default function AdminReviewsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<ReviewListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await reviewApi.getAll(page);
      setData(res);
    } catch { toast.error("Không thể tải đánh giá"); }
    setLoading(false);
  };

  useEffect(() => { if (user?.role === "admin") load(); }, [page, user]);

  async function handleHide(id: string) {
    try {
      await adminApi.hideReview(id);
      toast.success("Đã ẩn đánh giá");
      load();
    } catch { toast.error("Ẩn thất bại"); }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Quản lý đánh giá</h1>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-20 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : !data || data.items.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Không có đánh giá</p></Card>
      ) : (
        <div className="space-y-3">
          {data.items.map((r) => (
            <Card key={r.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-yellow-500">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                    <span className="text-xs text-text-secondary">{r.customerName}</span>
                    <span className={r.status === "Reported" ? "text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full" :
                      r.status === "Hidden" ? "text-xs bg-gray-50 text-text-secondary px-2 py-0.5 rounded-full" : ""}>
                      {r.status === "Reported" ? "Bị báo cáo" : r.status === "Hidden" ? "Đã ẩn" : ""}
                    </span>
                  </div>
                  <p className="text-sm text-text-primary">{r.content}</p>
                  <p className="text-xs text-text-secondary mt-1">{formatDate(r.createdAt)}</p>
                </div>
                {r.status !== "Hidden" && (
                  <Button variant="ghost" size="sm" className="text-red-500 shrink-0 ml-3" onClick={() => handleHide(r.id)}>Ẩn</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
