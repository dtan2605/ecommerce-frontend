import type { Metadata } from "next";
import { MainLayout } from "@/components/layout/MainLayout";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/contexts/CartContext";
import { NotificationsProvider } from "@/components/notifications/NotificationsProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "E-Commerce",
  description: "Nền tảng thương mại điện tử hàng đầu Việt Nam",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AuthProvider>
          <CartProvider>
            <NotificationsProvider>
              <MainLayout>{children}</MainLayout>
              <ToastProvider />
            </NotificationsProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
