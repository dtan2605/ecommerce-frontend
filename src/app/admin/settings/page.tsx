"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { adminApi } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import toast from "react-hot-toast";
import type { SystemSetting } from "@/types";

export default function AdminSettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
    else if (!authLoading && user?.role !== "admin") router.push("/");
  }, [user, authLoading, router]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSettings();
      setSettings(res);
    } catch { toast.error("Không thể tải cài đặt"); }
    setLoading(false);
  };

  useEffect(() => { if (user?.role === "admin") load(); }, [user]);

  async function handleSave() {
    setSaving(true);
    try {
      await adminApi.updateSettings(settings);
      toast.success("Đã lưu cài đặt");
    } catch { toast.error("Lưu thất bại"); }
    setSaving(false);
  }

  function updateValue(key: string, value: string) {
    setSettings((prev) => prev.map((s) => s.key === key ? { ...s, value } : s));
  }

  if (authLoading) return <div className="flex justify-center py-16"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" /></div>;
  if (!user || user.role !== "admin") return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Cài đặt hệ thống</h1>
        <Button onClick={handleSave} loading={saving}>Lưu thay đổi</Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 bg-surface-200 rounded-xl animate-pulse" />)}</div>
      ) : settings.length === 0 ? (
        <Card className="p-12 text-center"><p className="text-text-secondary">Không có cài đặt</p></Card>
      ) : (
        <div className="space-y-3">
          {settings.map((s) => (
            <Card key={s.key}>
              <div className="space-y-2">
                <label className="block text-sm font-medium">{s.key}</label>
                {s.description && <p className="text-xs text-text-secondary">{s.description}</p>}
                <Input value={s.value} onChange={(e) => updateValue(s.key, e.target.value)} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
