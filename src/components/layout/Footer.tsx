import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

const CUSTOMER_LINKS = [
  { href: "/orders", label: "Đơn hàng của tôi" },
  { href: "/wishlist", label: "Sản phẩm yêu thích" },
  { href: "/notifications", label: "Thông báo" },
  { href: "/profile", label: "Tài khoản" },
];

const ABOUT_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/products", label: "Tất cả sản phẩm" },
  { href: "/flash-sale", label: "Flash Sale" },
  { href: "/segments/binh-dan", label: "Khu vực mua sắm" },
  { href: "/register", label: "Đăng ký bán hàng" },
];

const CATEGORY_LINKS = [
  { href: "/categories/dien-tu", label: "Điện tử" },
  { href: "/categories/thoi-trang", label: "Thời trang" },
  { href: "/categories/nha-cua-doi-song", label: "Nhà cửa & Đời sống" },
  { href: "/categories/sach-van-phong", label: "Sách & Văn phòng" },
  { href: "/categories/the-thao-du-lich", label: "Thể thao & Du lịch" },
];

export function Footer() {
  return (
    <footer className="mt-12 border-t-4 border-primary bg-white">
      <div className="container-shop grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-4">
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-primary">Chăm sóc khách hàng</h3>
          <ul className="space-y-2 text-[13px] text-ink-secondary">
            {CUSTOMER_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-primary">Về E-Commerce</h3>
          <ul className="space-y-2 text-[13px] text-ink-secondary">
            {ABOUT_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-primary">Danh mục phổ biến</h3>
          <ul className="space-y-2 text-[13px] text-ink-secondary">
            {CATEGORY_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition-colors hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-primary">Thanh toán &amp; vận chuyển</h3>
          <ul className="space-y-2.5 text-[13px] text-ink-secondary">
            <li className="flex items-center gap-2">
              <Icon name="truck" className="h-4 w-4 text-primary" />
              Giao hàng toàn quốc
            </li>
            <li className="flex items-center gap-2">
              <Icon name="wallet" className="h-4 w-4 text-primary" />
              Thanh toán khi nhận hàng (COD)
            </li>
            <li className="flex items-center gap-2">
              <Icon name="credit-card" className="h-4 w-4 text-primary" />
              Cổng thanh toán trực tuyến VNPay
            </li>
            <li className="flex items-center gap-2">
              <Icon name="shield" className="h-4 w-4 text-primary" />
              Xác thực đơn hàng &amp; đánh giá đã mua
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-surface-200">
        <div className="container-shop flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-secondary sm:flex-row">
          <p>&copy; {new Date().getFullYear()} E-Commerce. Tất cả quyền được bảo lưu.</p>
          <p className="flex items-center gap-1.5">
            <Icon name="map-pin" className="h-3.5 w-3.5" />
            Việt Nam · Tiếng Việt · VND
          </p>
        </div>
      </div>
    </footer>
  );
}
