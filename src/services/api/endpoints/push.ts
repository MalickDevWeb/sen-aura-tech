import { request } from "../transport";
import { f, mapped, mapper, shape } from "../mappers/core";

export interface PushSubscriptionItem {
  id: string;
  compteId: string;
  endpoint: string;
  topics: string[];
  createdAt: string;
  updatedAt: string;
}

const toPushSubscription = mapper<PushSubscriptionItem>({
  id: f.str(),
  compteId: f.str(),
  endpoint: f.str(),
  topics: f.strList(),
  createdAt: f.date(),
  updatedAt: f.date(),
});

export const adminPushApi = {
  vapidKey() {
    return mapped(
      request("GET", "/api/admin/push/vapid-key"),
      shape({ success: f.bool(), configured: f.bool(), publicKey: f.orNull(f.optStr()) }),
    );
  },
  subscriptions() {
    return mapped(
      request("GET", "/api/admin/push/subscriptions"),
      shape({ success: f.bool(), subscriptions: f.list(toPushSubscription) }),
    );
  },
  subscribe(body: { endpoint: string; keys: { p256dh: string; auth: string }; topics: string[]; userAgent?: string }) {
    return mapped(
      request("POST", "/api/admin/push/subscribe", { body }),
      shape({ success: f.bool(), subscription: f.obj(toPushSubscription) }),
    );
  },
  unsubscribe(endpoint?: string) {
    return mapped(
      request("DELETE", "/api/admin/push/subscribe", { body: endpoint ? { endpoint } : {} }),
      shape({ success: f.bool(), removed: f.bool() }),
    );
  },
  test(body?: { title?: string; body?: string; url?: string }) {
    return mapped(
      request("POST", "/api/admin/push/test", { body: body ?? {} }),
      shape({ success: f.bool(), sent: f.num(), expired: f.num() }),
    );
  },
};
