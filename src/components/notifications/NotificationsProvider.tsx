"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import * as signalR from "@microsoft/signalr";
import { notificationApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Notification } from "@/types";

interface NotificationsContextValue {
  unreadCount: number;
  connected: boolean;
  lastNotification: Notification | null;
  refresh: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

function getHubUrl(): string {
  if (typeof window === "undefined") return "";
  const envUrl = process.env.NEXT_PUBLIC_GATEWAY_URL;
  const base =
    envUrl && !envUrl.includes("gateway:")
      ? envUrl
      : "https://shop-api.minhthu18.id.vn";
  return `${base.replace(/\/$/, "")}/hubs/notifications`;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [lastNotification, setLastNotification] = useState<Notification | null>(null);
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  const refreshUnread = useCallback(() => {
    if (!user) return;
    notificationApi
      .getUnreadCount()
      .then((d) => setUnreadCount(d.count))
      .catch(() => {});
  }, [user]);

  const refresh = useCallback(() => {
    refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setConnected(false);
      connectionRef.current?.stop().catch(() => {});
      connectionRef.current = null;
      return;
    }

    refreshUnread();

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(getHubUrl(), {
        accessTokenFactory: () => localStorage.getItem("accessToken") ?? "",
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    connectionRef.current = connection;

    connection.on("NotificationReceived", (notification: Notification) => {
      setLastNotification(notification);
      setUnreadCount((c) => c + 1);
    });

    connection.onreconnecting(() => setConnected(false));
    connection.onreconnected(() => {
      setConnected(true);
      refreshUnread();
    });
    connection.onclose(() => setConnected(false));

    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleFallback = () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      fallbackTimer = setTimeout(() => {
        if (connection.state !== signalR.HubConnectionState.Connected) {
          refreshUnread();
          scheduleFallback();
        }
      }, 30000);
    };

    connection
      .start()
      .then(() => setConnected(true))
      .catch(() => {
        setConnected(false);
        scheduleFallback();
      });

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      connection.off("NotificationReceived");
      connection.stop().catch(() => {});
      connectionRef.current = null;
    };
  }, [user, refreshUnread]);

  return (
    <NotificationsContext.Provider value={{ unreadCount, connected, lastNotification, refresh }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationsProvider");
  return ctx;
}
