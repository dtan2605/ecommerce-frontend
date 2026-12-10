"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { wishlistApi, catalogApi } from "@/lib/api";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatPrice } from "@/lib/utils";
import toast from "react-hot-toast";
import type { WishlistItem } from "@/types";

export default function WishlistPage() {
  const [hasToken, setHasToken] = useState(false);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    setHasToken(!!token);
    if (!token) { setLoading(false); return; }
    wishlistApi.getMyWishlist()
      .then(async (data) => {
        const products = await Promise.allSettled(
          data.map((item) => catalogApi.getProductById(item.productId))
        );
        setItems(data.map((item, i) => {
          const p = products[i];
          if (p.status === "fulfilled") {
            const prod = p.value;
            return {
              ...item,
              productName: prod.name,
              thumbnailUrl: prod.images[0]?.url,
              minPrice: prod.minPrice,
              maxPrice: prod.maxPrice,
            };
          }
          return item;
        }));
      })
      .catch(() => toast.error("Không thể tải danh sách yêu thích"))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (productId: string) => {
    setRemoving(productId);
    try {
      await wishlistApi.remove(productId);
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      toast.success("Đã xóa khỏi yêu thích");
    } catch {
      toast.error("Không thể xóa sản phẩm");
    } finally {
      setRemoving(null);
    }
  };

  const handleMoveToCart = async (productId: string) => {
    setRemoving(productId);
    try {
      await wishlistApi.moveToCart(productId);
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      toast.success("Đã thêm vào giỏ hàng");
    } catch {
      toast.error("Không thể thêm vào giỏ hàng");
    } finally {
      setRemoving(null);
    }
  };

  if (!hasToken) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Sản phẩm yêu thích</h1>
        <div className="text-5xl mb-4">♡</div>
        <h2 className="text-lg font-medium text-text-primary mb-2">Vui lòng đăng nhập</h2>
        <p className="text-text-secondary mb-6">Đăng nhập để xem danh sách yêu thích của bạn</p>
        <Link href="/login">
          <Button>Đăng nhập</Button>
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary mb-6">Sản phẩm yêu thích</h1>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">♡</div>
          <h2 className="text-lg font-medium text-text-primary mb-2">Chưa có sản phẩm yêu thích</h2>
          <p className="text-text-secondary mb-6">Hãy thêm sản phẩm bạn quan tâm vào danh sách yêu thích</p>
          <Link href="/">
            <Button>Tiếp tục mua sắm</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((item) => (
            <Card key={item.id} className="group relative">
              <button
                onClick={() => handleRemove(item.productId)}
                disabled={removing === item.productId}
                className="absolute top-2 right-2 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-white/80 hover:bg-red-50 text-red-500 transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </button>
              <Link href={`/products/${item.productId}`}>
                <div className="aspect-square overflow-hidden rounded-t-xl bg-surface-100">
                  <img
                    src={item.thumbnailUrl || "/placeholder.svg"}
                    alt={item.productName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-3">
                  <h3 className="text-sm font-medium text-text-primary line-clamp-2 mb-1">
                    {item.productName}
                  </h3>
                  <div className="text-base font-bold text-primary">
                    {item.minPrice === item.maxPrice
                      ? formatPrice(item.minPrice)
                      : `${formatPrice(item.minPrice)} - ${formatPrice(item.maxPrice)}`}
                  </div>
                </div>
              </Link>
              <div className="px-3 pb-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={removing === item.productId}
                  onClick={() => handleMoveToCart(item.productId)}
                >
                  Thêm vào giỏ hàng
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
