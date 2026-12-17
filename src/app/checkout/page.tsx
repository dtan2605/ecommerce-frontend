"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/lib/auth-context";
import { identityApi, orderApi, cartApi, recommendApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Icon } from "@/components/ui/Icon";
import { ProductImage } from "@/components/ui/ProductImage";
import AddressSelect from "@/components/address/AddressSelect";
import { formatPrice, cn } from "@/lib/utils";
import type { Address, ShippingAddress } from "@/types";
import toast from "react-hot-toast";

const ADDRESS_MODE_SAVED = "saved";
const ADDRESS_MODE_NEW = "new";
const PAYMENT_COD = "COD";
const PAYMENT_ONLINE = "VNPay";

function StepTitle({ step, title }: { step: number; title: string }) {
  return (
    <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink-primary">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
        {step}
      </span>
      {title}
    </h2>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, loading, refreshCart } = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressMode, setAddressMode] = useState(ADDRESS_MODE_SAVED);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [manualAddress, setManualAddress] = useState({
    fullName: "",
    phone: "",
    street: "",
    ward: "",
    district: "",
    city: "",
  });
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_COD);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && user.role === "customer") {
      identityApi
        .getAddresses()
        .then((data) => {
          setAddresses(data);
          const def = data.find((a) => a.isDefault) || data[0];
          if (def) setSelectedAddressId(def.id);
          if (data.length === 0) setAddressMode(ADDRESS_MODE_NEW);
        })
        .catch(() => setAddressMode(ADDRESS_MODE_NEW));
    }
  }, [user]);

  useEffect(() => {
    if (!loading && (!cart || cart.items.length === 0)) {
      router.replace("/cart");
    }
  }, [loading, cart, router]);

  if (loading) {
    return (
      <div className="container-shop py-4">
        <div className="skeleton mb-3 h-7 w-36" />
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-28 w-full rounded" />
            ))}
          </div>
          <div className="skeleton h-64 w-full rounded" />
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) return null;

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const canOrder = !!user && user.role === "customer";
  const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  const buildShippingAddress = (): ShippingAddress | null => {
    if (!user || user.role !== "customer") return null;
    if (addressMode === ADDRESS_MODE_NEW) {
      if (!manualAddress.fullName || !manualAddress.phone || !manualAddress.street || !manualAddress.city) return null;
      return {
        fullName: manualAddress.fullName,
        phone: manualAddress.phone,
        street: manualAddress.street,
        ward: manualAddress.ward || undefined,
        district: manualAddress.district || undefined,
        city: manualAddress.city,
      };
    }
    if (!selectedAddress) return null;
    return {
      fullName: selectedAddress.name,
      phone: selectedAddress.phone,
      street: selectedAddress.street,
      ward: selectedAddress.ward,
      district: selectedAddress.district,
      city: selectedAddress.city,
    };
  };

  const handlePlaceOrder = async () => {
    if (!user || user.role !== "customer") {
      toast.error("Vui lòng đăng nhập với tư cách khách hàng");
      return;
    }
    const shipping = buildShippingAddress();
    if (!shipping) {
      toast.error("Vui lòng nhập địa chỉ giao hàng");
      return;
    }

    setSubmitting(true);
    try {
      const returnUrl = `${window.location.origin}/payment/success`;
      const cancelUrl = `${window.location.origin}/payment/cancel`;

      const orderPayload = {
        shippingAddress: shipping,
        note: note || undefined,
        couponCode: cart.couponCode || undefined,
        discountAmount: cart.discountAmount || undefined,
        shippingFee: cart.shippingFee,
        taxAmount: cart.estimatedTax,
        paymentMethod,
        returnUrl,
        cancelUrl,
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          productName: i.productName,
          thumbnailUrl: i.thumbnailUrl,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          sellerId: i.sellerId,
        })),
      };

      const res = await orderApi.create(orderPayload);
      if (!res.success) {
        toast.error(res.error || "Tạo đơn hàng thất bại");
        return;
      }

      sessionStorage.setItem("checkout_orderId", res.orderId);
      sessionStorage.setItem("checkout_cartId", cart.id);

      for (const item of cart.items) {
        recommendApi.track({ productId: item.productId, actionType: "Purchase", sessionId: res.orderId });
      }

      if (res.redirectUrl) {
        window.location.href = res.redirectUrl;
        return;
      }

      await cartApi.clearCart(cart.id);
      await refreshCart();
      toast.success("Đặt hàng thành công!");
      router.push(`/orders/${res.orderId}`);
    } catch {
      toast.error("Đặt hàng thất bại, vui lòng thử lại");
    } finally {
      setSubmitting(false);
    }
  };

  const radioDot = (active: boolean) => (
    <span
      className={cn(
        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
        active ? "border-primary" : "border-surface-300"
      )}
    >
      {active && <span className="h-2 w-2 rounded-full bg-primary" />}
    </span>
  );

  return (
    <div className="container-shop py-4">
      <nav className="mb-2.5 flex items-center gap-1.5 text-xs text-ink-secondary" aria-label="Breadcrumb">
        <Link href="/cart" className="transition-colors hover:text-primary">
          Giỏ hàng
        </Link>
        <Icon name="chevron-right" className="h-3 w-3 text-ink-muted" />
        <span className="text-ink-primary">Thanh toán</span>
      </nav>

      <h1 className="mb-3 text-lg font-semibold text-ink-primary md:text-xl">Thanh toán</h1>

      {!canOrder && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Icon name="lock" className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">
            {user
              ? "Chỉ tài khoản khách hàng (customer) mới có thể đặt hàng. Vui lòng đăng nhập bằng tài khoản khách hàng."
              : "Vui lòng đăng nhập để hoàn tất đặt hàng."}
          </span>
          <Link
            href="/login"
            className="shrink-0 font-medium text-primary underline underline-offset-2 hover:text-primary-700"
          >
            {user ? "Đổi tài khoản" : "Đăng nhập"}
          </Link>
        </div>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          {/* Shipping address */}
          <section className="rounded bg-white p-4 shadow-card">
            <StepTitle step={1} title="Địa chỉ giao hàng" />

            {addresses.length > 0 && (
              <div className="mb-3 flex gap-5">
                {[
                  { mode: ADDRESS_MODE_SAVED, label: "Địa chỉ đã lưu" },
                  { mode: ADDRESS_MODE_NEW, label: "Địa chỉ mới" },
                ].map((opt) => (
                  <label key={opt.mode} className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-primary">
                    <input
                      type="radio"
                      name="addressMode"
                      className="sr-only"
                      checked={addressMode === opt.mode}
                      onChange={() => setAddressMode(opt.mode)}
                    />
                    {radioDot(addressMode === opt.mode)}
                    {opt.label}
                  </label>
                ))}
              </div>
            )}

            {addressMode === ADDRESS_MODE_SAVED ? (
              addresses.length === 0 ? (
                <p className="text-sm text-ink-secondary">
                  Bạn chưa có địa chỉ nào.{" "}
                  <button
                    type="button"
                    onClick={() => setAddressMode(ADDRESS_MODE_NEW)}
                    className="font-medium text-primary hover:underline"
                  >
                    Nhập địa chỉ mới
                  </button>{" "}
                  hoặc thêm trong{" "}
                  <Link href="/profile/addresses" className="font-medium text-primary hover:underline">
                    hồ sơ
                  </Link>
                  .
                </p>
              ) : (
                <div className="space-y-2">
                  {addresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <label
                        key={addr.id}
                        className={cn(
                          "flex cursor-pointer gap-2.5 rounded-sm border px-3 py-2.5 transition-colors",
                          active ? "border-primary bg-primary-50/60" : "border-surface-300 hover:border-primary-300"
                        )}
                      >
                        <input
                          type="radio"
                          name="address"
                          value={addr.id}
                          checked={active}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="sr-only"
                        />
                        {radioDot(active)}
                        <div className="min-w-0 text-[13px]">
                          <p className="font-medium text-ink-primary">
                            {addr.name}
                            <span className="ml-2 font-normal text-ink-secondary">{addr.phone}</span>
                            {addr.isDefault && (
                              <span className="ml-2 rounded-sm bg-primary-50 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                                Mặc định
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-ink-secondary">
                            {addr.street}, {addr.ward}, {addr.district}, {addr.city}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Họ tên"
                    value={manualAddress.fullName}
                    onChange={(e) => setManualAddress({ ...manualAddress, fullName: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    required
                  />
                  <Input
                    label="Số điện thoại"
                    value={manualAddress.phone}
                    onChange={(e) => setManualAddress({ ...manualAddress, phone: e.target.value })}
                    placeholder="09xx xxx xxx"
                    required
                  />
                </div>
                <Input
                  label="Địa chỉ"
                  value={manualAddress.street}
                  onChange={(e) => setManualAddress({ ...manualAddress, street: e.target.value })}
                  placeholder="Số nhà, tên đường"
                  required
                />
                <AddressSelect
                  province={manualAddress.city}
                  ward={manualAddress.ward}
                  onProvinceChange={(city) => setManualAddress({ ...manualAddress, city, ward: "", district: "" })}
                  onWardChange={(ward) => setManualAddress({ ...manualAddress, ward })}
                />
              </div>
            )}
          </section>

          {/* Payment method */}
          <section className="rounded bg-white p-4 shadow-card">
            <StepTitle step={2} title="Phương thức thanh toán" />
            <div className="space-y-2">
              {[
                {
                  value: PAYMENT_COD,
                  icon: "wallet" as const,
                  title: "Thanh toán khi nhận hàng (COD)",
                  hint: "Thanh toán bằng tiền mặt khi nhận hàng",
                },
                {
                  value: PAYMENT_ONLINE,
                  icon: "credit-card" as const,
                  title: "Chuyển khoản trực tuyến",
                  hint: "Thanh toán qua cổng thanh toán điện tử (VNPay)",
                },
              ].map((opt) => {
                const active = paymentMethod === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-sm border px-3 py-3 transition-colors",
                      active ? "border-primary bg-primary-50/60" : "border-surface-300 hover:border-primary-300"
                    )}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.value}
                      checked={active}
                      onChange={() => setPaymentMethod(opt.value)}
                      className="sr-only"
                    />
                    {radioDot(active)}
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm",
                        active ? "bg-primary text-white" : "bg-surface-100 text-ink-secondary"
                      )}
                    >
                      <Icon name={opt.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink-primary">{opt.title}</span>
                      <span className="mt-0.5 block text-xs text-ink-secondary">{opt.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Note */}
          <section className="rounded bg-white p-4 shadow-card">
            <StepTitle step={3} title="Ghi chú" />
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú cho người bán hoặc đơn vị vận chuyển..."
              rows={3}
              className="w-full resize-none rounded-sm border border-surface-300 px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </section>
        </div>

        {/* Order summary */}
        <aside className="rounded bg-white p-4 shadow-card lg:sticky lg:top-3">
          <h2 className="mb-3 text-sm font-semibold text-ink-primary">Đơn hàng ({totalItems})</h2>

          <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item.id} className="flex items-start gap-2.5">
                <ProductImage
                  src={item.thumbnailUrl}
                  alt={item.productName}
                  className="h-12 w-12 shrink-0 rounded-sm"
                  iconClassName="h-5 w-5"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs leading-4 text-ink-primary">{item.productName}</p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    {formatPrice(item.unitPrice)} × {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-xs font-medium text-ink-primary">{formatPrice(item.totalPrice)}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 space-y-2 border-t border-surface-100 pt-3 text-[13px]">
            <div className="flex justify-between">
              <span className="text-ink-secondary">Tạm tính</span>
              <span>{formatPrice(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Phí vận chuyển</span>
              <span>{formatPrice(cart.shippingFee)}</span>
            </div>
            {cart.discountAmount ? (
              <div className="flex justify-between">
                <span className="text-ink-secondary">Giảm giá</span>
                <span className="text-success">-{formatPrice(cart.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-ink-secondary">Thuế</span>
              <span>{formatPrice(cart.estimatedTax)}</span>
            </div>
          </div>

          <div className="mt-3 flex items-baseline justify-between border-t border-surface-100 pt-3">
            <span className="text-sm font-medium text-ink-primary">Tổng cộng</span>
            <span className="text-lg font-semibold text-primary">{formatPrice(cart.total)}</span>
          </div>

          <Button
            className="mt-4 h-11 w-full rounded-sm text-sm"
            size="lg"
            loading={submitting}
            onClick={handlePlaceOrder}
            disabled={!canOrder}
          >
            {canOrder
              ? paymentMethod === PAYMENT_ONLINE
                ? "Đặt hàng và thanh toán"
                : "Đặt hàng"
              : "Vui lòng đăng nhập"}
          </Button>
          <p className="mt-2.5 flex items-center justify-center gap-1 text-[11px] text-ink-muted">
            <Icon name="shield" className="h-3.5 w-3.5" />
            Thông tin đơn hàng được bảo mật
          </p>
        </aside>
      </div>
    </div>
  );
}
