"use client";

import Link from "next/link";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ProductImage } from "@/components/ui/ProductImage";
import { formatPrice } from "@/lib/utils";
import toast from "react-hot-toast";

export default function CartPage() {
  const { cart, loading, updateQuantity, removeItem, clearCart, refreshCart } = useCart();

  if (loading) {
    return (
      <div className="container-shop py-4">
        <div className="skeleton mb-3 h-7 w-36" />
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 rounded bg-white p-4 shadow-card">
              <div className="skeleton h-20 w-20 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-2/3" />
                <div className="skeleton h-3.5 w-1/3" />
              </div>
              <div className="skeleton hidden h-8 w-28 md:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container-shop py-4">
        <div className="flex flex-col items-center justify-center rounded bg-white px-4 py-20 text-center shadow-card">
          <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary-50 text-primary">
            <Icon name="cart" className="h-10 w-10" strokeWidth={1.5} />
          </span>
          <h1 className="text-lg font-semibold text-ink-primary">Giỏ hàng trống</h1>
          <p className="mt-1 text-sm text-ink-secondary">Hãy thêm sản phẩm vào giỏ hàng để tiếp tục mua sắm.</p>
          <Link
            href="/products"
            className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-sm bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            Mua sắm ngay
            <Icon name="arrow-right" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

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
    <div className="container-shop py-4">
      <div className="mb-3 flex items-baseline gap-2">
        <h1 className="text-lg font-semibold text-ink-primary md:text-xl">Giỏ hàng</h1>
        <span className="text-sm text-ink-secondary">({totalItems} sản phẩm)</span>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Item list */}
        <div className="rounded bg-white shadow-card">
          <div className="hidden grid-cols-[minmax(0,1fr)_110px_120px_110px_44px] items-center gap-2 border-b border-surface-100 px-4 py-3 text-xs text-ink-secondary md:grid">
            <span>Sản phẩm</span>
            <span className="text-right">Đơn giá</span>
            <span className="text-center">Số lượng</span>
            <span className="text-right">Số tiền</span>
            <span className="sr-only">Thao tác</span>
          </div>

          <div className="divide-y divide-surface-100">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-3 py-3.5 sm:grid-cols-[80px_minmax(0,1fr)] sm:px-4 md:grid-cols-[minmax(0,1fr)_110px_120px_110px_44px] md:gap-2"
              >
                {/* Product */}
                <div className="col-span-2 flex min-w-0 items-start gap-3 md:col-span-1">
                  <Link href={`/products/${item.productId}`} className="block shrink-0">
                    <ProductImage
                      src={item.thumbnailUrl}
                      alt={item.productName}
                      className="h-[72px] w-[72px] rounded-sm sm:h-20 sm:w-20"
                      iconClassName="h-7 w-7"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.productId}`}
                      className="line-clamp-2 text-[13px] leading-5 text-ink-primary transition-colors hover:text-primary"
                    >
                      {item.productName}
                    </Link>
                    <p className="mt-1.5 text-xs text-ink-secondary md:hidden">
                      {formatPrice(item.unitPrice)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="mt-2 inline-flex items-center gap-1 text-xs text-ink-secondary transition-colors hover:text-primary md:hidden"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>

                {/* Unit price */}
                <span className="hidden text-right text-[13px] text-ink-primary md:block">
                  {formatPrice(item.unitPrice)}
                </span>

                {/* Quantity */}
                <div className="flex items-center justify-start md:justify-center">
                  <div className="flex h-8 items-stretch overflow-hidden rounded-sm border border-surface-300">
                    <button
                      type="button"
                      aria-label="Giảm số lượng"
                      onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      className="flex w-8 items-center justify-center text-ink-secondary transition-colors hover:bg-surface-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Icon name="minus" className="h-3.5 w-3.5" />
                    </button>
                    <span className="flex w-10 items-center justify-center border-x border-surface-300 text-[13px] font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Tăng số lượng"
                      onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                      className="flex w-8 items-center justify-center text-ink-secondary transition-colors hover:bg-surface-100"
                    >
                      <Icon name="plus" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Total */}
                <span className="text-right text-sm font-semibold text-primary">
                  {formatPrice(item.totalPrice)}
                </span>

                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Xóa ${item.productName} khỏi giỏ hàng`}
                  className="hidden h-8 w-8 items-center justify-center justify-self-end rounded-sm text-ink-muted transition-colors hover:bg-primary-50 hover:text-primary md:flex"
                >
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-surface-100 px-4 py-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-[13px] text-ink-secondary transition-colors hover:text-primary"
            >
              <Icon name="chevron-left" className="h-3.5 w-3.5" />
              Tiếp tục mua sắm
            </Link>
            <button
              type="button"
              onClick={async () => {
                await clearCart();
                toast.success("Đã xóa giỏ hàng");
                refreshCart();
              }}
              className="text-[13px] text-ink-secondary transition-colors hover:text-primary"
            >
              Xóa tất cả
            </button>
          </div>
        </div>

        {/* Summary */}
        <aside className="rounded bg-white p-4 shadow-card lg:sticky lg:top-3">
          <h2 className="mb-3 text-sm font-semibold text-ink-primary">Tóm tắt đơn hàng</h2>
          <div className="space-y-2.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-ink-secondary">Tạm tính ({totalItems} sản phẩm)</span>
              <span className="text-ink-primary">{formatPrice(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Phí vận chuyển</span>
              <span className="text-ink-primary">{formatPrice(cart.shippingFee)}</span>
            </div>
            {cart.discountAmount ? (
              <div className="flex justify-between">
                <span className="text-ink-secondary">Giảm giá</span>
                <span className="text-success">-{formatPrice(cart.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-ink-secondary">Thuế</span>
              <span className="text-ink-primary">{formatPrice(cart.estimatedTax)}</span>
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between border-t border-surface-100 pt-3">
            <span className="text-sm font-medium text-ink-primary">Tổng cộng</span>
            <span className="text-lg font-semibold text-primary">{formatPrice(cart.total)}</span>
          </div>

          <Link href="/checkout" className="mt-4 block">
            <Button className="h-11 w-full rounded-sm text-sm">Tiến hành đặt hàng</Button>
          </Link>
          <p className="mt-2.5 flex items-center justify-center gap-1 text-[11px] text-ink-muted">
            <Icon name="shield" className="h-3.5 w-3.5" />
            Thanh toán an toàn · COD hoặc VNPay
          </p>
        </aside>
      </div>
    </div>
  );
}
