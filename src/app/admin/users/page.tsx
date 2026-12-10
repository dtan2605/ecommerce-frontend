"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TierBadge } from "@/components/product/TierBadge";
import { formatDate, cn } from "@/lib/utils";
import toast from "react-hot-toast";
import type { AdminUser, PaginatedResponse } from "@/types";

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<PaginatedResponse<AdminUser> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [roleModal, setRoleModal] = useState<string | null>(null);
  const [newRole, setNewRole] = useState("");
  const [tierModal, setTierModal] = useState<string | null>(null);
  const [newTier, setNewTier] = useState("Bronze");

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await adminApi.getUsers({ page });
        setData(res);
      } catch { toast.error("Không thể tải danh sách"); }
      setLoading(false);
    }
    if (user?.role === "admin") load();
  }, [page, user]);

  async function handleRoleChange() {
    if (!roleModal || !newRole) return;
    try {
      await adminApi.updateUserRole(roleModal, newRole);
      toast.success("Đã cập nhật vai trò");
      setRoleModal(null);
      const res = await adminApi.getUsers({ page });
      setData(res);
    } catch { toast.error("Cập nhật thất bại"); }
  }

  async function handleToggleLock(id: string, lock: boolean) {
    try {
      await adminApi.updateUserStatus(id, lock);
      toast.success(lock ? "Đã khóa tài khoản" : "Đã mở khóa");
      const res = await adminApi.getUsers({ page });
      setData(res);
    } catch { toast.error("Thao tác thất bại"); }
  }

  async function handleTierChange() {
    if (!tierModal || !newTier) return;
    try {
      await adminApi.updateUserTier(tierModal, newTier);
      toast.success("Đã cập nhật hạng thành viên");
      setTierModal(null);
      const res = await adminApi.getUsers({ page });
      setData(res);
    } catch { toast.error("Cập nhật thất bại"); }
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  const roles = ["Customer", "Seller", "Staff", "Admin"];
  const tiers = ["Bronze", "Silver", "Gold", "Platinum"];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Quản lý người dùng</h1>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : !data || data.items.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Không có người dùng</p></Card>
      ) : (
        <div className="space-y-2">
          {data.items.map((u) => (
            <Card key={u.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                    {u.name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{u.name}</p>
                    <p className="text-xs text-text-secondary truncate">{u.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full font-medium",
                    u.role === "Admin" ? "bg-purple-50 text-purple-600" :
                    u.role === "Seller" ? "bg-blue-50 text-blue-600" :
                    u.role === "Staff" ? "bg-amber-50 text-amber-600" :
                    "bg-gray-50 text-text-secondary"
                  )}>{u.role}</span>
                  <TierBadge tier={u.tier} />
                  <span className={cn(
                    "text-xs px-2 py-0.5 rounded-full",
                    u.isLocked ? "bg-red-50 text-red-600" : "bg-green-50 text-success"
                  )}>{u.isLocked ? "Khóa" : "HĐ"}</span>
                  <button onClick={() => { setRoleModal(u.id); setNewRole(u.role); }}
                    className="text-xs text-primary hover:underline">Đổi role</button>
                  <button onClick={() => { setTierModal(u.id); setNewTier(u.tier || "Bronze"); }}
                    className="text-xs text-primary hover:underline">Đổi hạng</button>
                  <button onClick={() => handleToggleLock(u.id, !u.isLocked)}
                    className="text-xs text-red-500 hover:underline">{u.isLocked ? "Mở" : "Khóa"}</button>
                </div>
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

      <Modal open={!!roleModal} onClose={() => setRoleModal(null)} title="Đổi vai trò">
        <div className="space-y-4">
          <select value={newRole} onChange={(e) => setNewRole(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm">
            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <Button onClick={handleRoleChange} className="w-full">Cập nhật</Button>
        </div>
      </Modal>

      <Modal open={!!tierModal} onClose={() => setTierModal(null)} title="Đổi hạng thành viên">
        <div className="space-y-4">
          <select value={newTier} onChange={(e) => setNewTier(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-gray-200 text-sm">
            {tiers.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <Button onClick={handleTierChange} className="w-full">Cập nhật</Button>
        </div>
      </Modal>
    </div>
  );
}
