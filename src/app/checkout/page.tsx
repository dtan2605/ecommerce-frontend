"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/lib/auth-context";
import { identityApi, orderApi, cartApi, recommendApi } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import AddressSelect from "@/components/address/AddressSelect";
import { formatPrice } from "@/lib/utils";
import type { Address, ShippingAddress } from "@/types";
import toast from "react-hot-toast";

const ADDRESS_MODE_SAVED = "saved";
const ADDRESS_MODE_NEW = "new";
const PAYMENT_COD = "COD";
const PAYMENT_ONLINE = "VNPay";

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, loading, refreshCart } = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressMode, setAddressMode] = useState(ADDRESS_MODE_SAVED);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [manualAddress, setManualAddress] = useState({
    fullName: "", phone: "", street: "", ward: "", district: "", city: "",
  });
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_COD);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && user.role === "customer") {
      identityApi.getAddresses().then((data) => {
        setAddresses(data);
        const def = data.find((a) => a.isDefault) || data[0];
        if (def) setSelectedAddressId(def.id);
        if (data.length === 0) setAddressMode(ADDRESS_MODE_NEW);
      }).catch(() => setAddressMode(ADDRESS_MODE_NEW));
    }
  }, [user]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="animate-pulse space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 bg-surface-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    router.replace("/cart");
    return null;
  }

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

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

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Thanh toán</h1>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-5">
          {/* Địa chỉ giao hàng */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-semibold mb-3">Địa chỉ giao hàng</h2>

            {addresses.length > 0 && (
              <div className="flex gap-4 mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="addressMode" checked={addressMode === ADDRESS_MODE_SAVED}
                    onChange={() => setAddressMode(ADDRESS_MODE_SAVED)}
                    className="accent-primary" />
                  <span className="text-sm">Địa chỉ đã lưu</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="addressMode" checked={addressMode === ADDRESS_MODE_NEW}
                    onChange={() => setAddressMode(ADDRESS_MODE_NEW)}
                    className="accent-primary" />
                  <span className="text-sm">Địa chỉ mới</span>
                </label>
              </div>
            )}

            {addressMode === ADDRESS_MODE_SAVED ? (
              addresses.length === 0 ? (
                <p className="text-sm text-text-secondary">
                  Vui lòng thêm địa chỉ trong trang{" "}
                  <a href="/profile/addresses" className="text-primary underline">hồ sơ</a>
                </p>
              ) : (
                <div className="space-y-2">
                  {addresses.map((addr) => (
                    <label key={addr.id}
                      className={`block p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedAddressId === addr.id
                          ? "border-primary bg-primary-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}>
                      <input type="radio" name="address" value={addr.id}
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="sr-only" />
                      <p className="font-medium text-sm">{addr.name}</p>
                      <p className="text-text-secondary text-xs mt-0.5">{addr.phone}</p>
                      <p className="text-text-secondary text-xs mt-0.5">
                        {addr.street}, {addr.ward}, {addr.district}, {addr.city}
                      </p>
                    </label>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Họ tên" value={manualAddress.fullName}
                    onChange={(e) => setManualAddress({ ...manualAddress, fullName: e.target.value })} required />
                  <Input label="Số điện thoại" value={manualAddress.phone}
                    onChange={(e) => setManualAddress({ ...manualAddress, phone: e.target.value })} required />
                </div>
                <Input label="Địa chỉ" value={manualAddress.street}
                  onChange={(e) => setManualAddress({ ...manualAddress, street: e.target.value })}
                  placeholder="Số nhà, tên đường" required />
                <AddressSelect
                  province={manualAddress.city}
                  ward={manualAddress.ward}
                  onProvinceChange={(city) => setManualAddress({ ...manualAddress, city, ward: "", district: "" })}
                  onWardChange={(ward) => setManualAddress({ ...manualAddress, ward })}
                />
              </div>
            )}
          </div>

          {/* Ghi chú */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-semibold mb-3">Ghi chú</h2>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú cho người bán..."
              rows={3}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            />
          </div>

          {/* Phương thức thanh toán */}
          <div className="bg-white rounded-xl border border-gray-100 p-5">
            <h2 className="font-semibold mb-3">Phương thức thanh toán</h2>
            <div className="space-y-3">
              <label className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                paymentMethod === PAYMENT_COD ? "border-primary bg-primary-50" : "border-gray-200 hover:border-gray-300"
              }`}>
                <input type="radio" name="paymentMethod" value={PAYMENT_COD}
                  checked={paymentMethod === PAYMENT_COD}
                  onChange={() => setPaymentMethod(PAYMENT_COD)}
                  className="accent-primary" />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">Thanh toán khi nhận hàng (COD)</p>
                    <p className="text-xs text-text-secondary">Thanh toán bằng tiền mặt khi nhận hàng</p>
                  </div>
                </div>
              </label>

              <label className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                paymentMethod === PAYMENT_ONLINE ? "border-primary bg-primary-50" : "border-gray-200 hover:border-gray-300"
              }`}>
                <input type="radio" name="paymentMethod" value={PAYMENT_ONLINE}
                  checked={paymentMethod === PAYMENT_ONLINE}
                  onChange={() => setPaymentMethod(PAYMENT_ONLINE)}
                  className="accent-primary" />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-surface-100 flex items-center justify-center">
                    <span className="text-xs font-bold text-text-secondary">Pay</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">Chuyển khoản trực tuyến</p>
                    <p className="text-xs text-text-secondary">Thanh toán qua cổng thanh toán điện tử (VNPay)</p>
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 h-fit space-y-3 sticky top-24">
          <h2 className="font-semibold">Đơn hàng</h2>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {cart.items.map((item) => (
              <div key={item.id} className="flex gap-3">
                <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-surface-100 shrink-0">
                  {item.thumbnailUrl ? (
                    <Image src={item.thumbnailUrl} alt={item.productName} fill className="object-cover" />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs line-clamp-2">{item.productName}</p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    SL: {item.quantity} x {formatPrice(item.unitPrice)}
                  </p>
                </div>
                <p className="text-xs font-medium shrink-0">{formatPrice(item.totalPrice)}</p>
              </div>
            ))}
          </div>

          <hr className="border-gray-100" />

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Tạm tính</span>
              <span>{formatPrice(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Phí vận chuyển</span>
              <span>{formatPrice(cart.shippingFee)}</span>
            </div>
            {cart.discountAmount ? (
              <div className="flex justify-between">
                <span className="text-text-secondary">Giảm giá</span>
                <span className="text-success">-{formatPrice(cart.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-text-secondary">Thuế</span>
              <span>{formatPrice(cart.estimatedTax)}</span>
            </div>
            <hr className="border-gray-100" />
            <div className="flex justify-between font-semibold text-base">
              <span>Tổng cộng</span>
              <span className="text-primary">{formatPrice(cart.total)}</span>
            </div>
          </div>

          <Button
            className="w-full"
            loading={submitting}
            onClick={handlePlaceOrder}
            disabled={!user || user.role !== "customer"}
          >
            {user && user.role === "customer" ? (
              paymentMethod === PAYMENT_ONLINE ? "Đặt hàng và thanh toán" : "Đặt hàng"
            ) : "Vui lòng đăng nhập"}
          </Button>
        </div>
      </div>
    </div>
  );
}
