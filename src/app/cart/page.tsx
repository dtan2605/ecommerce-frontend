"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/utils";
import toast from "react-hot-toast";

export default function CartPage() {
  const { cart, loading, updateQuantity, removeItem, clearCart, refreshCart } =
    useCart();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-surface-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-surface-100 flex items-center justify-center">
          <svg className="w-10 h-10 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold mb-2">Giỏ hàng trống</h2>
        <p className="text-text-secondary mb-6">Hãy thêm sản phẩm vào giỏ hàng để tiếp tục mua sắm</p>
        <Link href="/products">
          <Button>Mua sắm ngay</Button>
        </Link>
      </div>
    );
  }

  const handleQuantityChange = async (itemId: string, qty: number) => {
    if (qty < 1) return;
    try {
      await updateQuantity(itemId, qty);
    } catch {
      toast.error("Không thể cập nhật số lượng");
    }
  };

  const handleRemove = async (itemId: string) => {
    try {
      await removeItem(itemId);
      toast.success("Đã xóa sản phẩm");
    } catch {
      toast.error("Không thể xóa sản phẩm");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Giỏ hàng</h1>

      <div className="space-y-3">
        {cart.items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-4 p-4 bg-white rounded-xl border border-gray-100"
          >
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-surface-100 shrink-0">
              {item.thumbnailUrl ? (
                <Image src={item.thumbnailUrl} alt={item.productName} fill className="object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-text-secondary text-xs">No img</div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <Link href={`/products/${item.productId}`} className="font-medium text-sm hover:text-primary line-clamp-2">
                {item.productName}
              </Link>
              <p className="text-sm text-text-secondary mt-1">{formatPrice(item.unitPrice)}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-sm hover:bg-surface-100 disabled:opacity-30"
                disabled={item.quantity <= 1}
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
              <button
                onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-sm hover:bg-surface-100"
              >
                +
              </button>
            </div>

            <div className="text-right min-w-[100px]">
              <p className="font-semibold text-sm">{formatPrice(item.totalPrice)}</p>
            </div>

            <button
              onClick={() => handleRemove(item.id)}
              className="p-2 text-text-secondary hover:text-red-500 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-start justify-between">
        <button
          onClick={async () => {
            await clearCart();
            toast.success("Đã xóa giỏ hàng");
            refreshCart();
          }}
          className="text-sm text-text-secondary hover:text-red-500 transition-colors"
        >
          Xóa tất cả
        </button>

        <div className="bg-white rounded-xl border border-gray-100 p-5 min-w-[300px] space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Tạm tính</span>
            <span>{formatPrice(cart.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Phí vận chuyển</span>
            <span>{formatPrice(cart.shippingFee)}</span>
          </div>
          {cart.discountAmount ? (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">Giảm giá</span>
              <span className="text-success">-{formatPrice(cart.discountAmount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">Thuế</span>
            <span>{formatPrice(cart.estimatedTax)}</span>
          </div>
          <hr className="border-gray-100" />
          <div className="flex justify-between font-semibold text-base">
            <span>Tổng cộng</span>
            <span className="text-primary">{formatPrice(cart.total)}</span>
          </div>

          <Link href="/checkout" className="block">
            <Button className="w-full mt-2">Tiến hành đặt hàng</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
