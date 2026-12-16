import { request } from "../transport";

export interface PushSubscriptionItem {
  id: string;
  compteId: string;
  endpoint: string;
  topics: string[];
  createdAt: string;
  updatedAt: string;
}

export const adminPushApi = {
  vapidKey() {
    return request<{ success: boolean; configured: boolean; publicKey: string | null }>(
      "GET",
      "/api/admin/push/vapid-key",
    );
  },
  subscriptions() {
    return request<{ success: boolean; subscriptions: PushSubscriptionItem[] }>(
      "GET",
      "/api/admin/push/subscriptions",
    );
  },
  subscribe(body: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    topics: string[];
    userAgent?: string;
  }) {
    return request<{ success: boolean; subscription: PushSubscriptionItem }>("POST", "/api/admin/push/subscribe", {
      body,
    });
  },
  unsubscribe(endpoint?: string) {
    return request<{ success: boolean; removed: boolean }>("DELETE", "/api/admin/push/subscribe", {
      body: endpoint ? { endpoint } : {},
    });
  },
  test(body?: { title?: string; body?: string; url?: string }) {
    return request<{ success: boolean; sent: number; expired: number }>("POST", "/api/admin/push/test", {
      body: body ?? {},
    });
  },
};
