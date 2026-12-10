import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-100 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h3 className="font-semibold text-text-primary mb-4">Hỗ trợ</h3>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li><Link href="#" className="hover:text-primary transition-colors">Trung tâm trợ giúp</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Chính sách bảo hành</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Chính sách đổi trả</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-text-primary mb-4">Về chúng tôi</h3>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li><Link href="#" className="hover:text-primary transition-colors">Giới thiệu</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Tuyển dụng</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Điều khoản</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-text-primary mb-4">Danh mục</h3>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li><Link href="/products" className="hover:text-primary transition-colors">Tất cả sản phẩm</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Hàng mới về</Link></li>
              <li><Link href="/flash-sale" className="hover:text-primary transition-colors">⚡ Khuyến mãi Flash</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-text-primary mb-4">Kết nối</h3>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li><Link href="#" className="hover:text-primary transition-colors">Facebook</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Instagram</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Zalo</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-gray-100 text-center text-sm text-text-secondary">
          &copy; {new Date().getFullYear()} E-Commerce. Tất cả quyền được bảo lưu.
        </div>
      </div>
    </footer>
  );
}
