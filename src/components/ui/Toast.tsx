"use client";

import { Toaster } from "react-hot-toast";

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      gutter={8}
      toastOptions={{
        duration: 3000,
        style: {
          background: "#222222",
          color: "#fff",
          borderRadius: "12px",
          fontSize: "14px",
          padding: "12px 16px",
        },
        success: {
          iconTheme: { primary: "#00AB56", secondary: "#fff" },
        },
        error: {
          iconTheme: { primary: "#FF424E", secondary: "#fff" },
        },
      }}
    />
  );
}
