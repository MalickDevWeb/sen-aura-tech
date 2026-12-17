import React, { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Send } from "lucide-react";
import { adminPushApi } from "@/services/api/endpoints/push";
import { Badge, Button, Card, useNotice } from "@/shared/ui";

const TOPIC_OPTIONS = [
  { id: "all", label: "Toutes les alertes" },
  { id: "quotes", label: "Devis & Projets" },
  { id: "orders", label: "Commandes Boutique" },
  { id: "finance", label: "Finance & Paiements" },
  { id: "ambassadors", label: "Ambassadeurs" },
  { id: "academy", label: "Academy & Certificats" },
  { id: "recruitment", label: "Recrutement & CV" },
  { id: "partners", label: "Partenaires" },
  { id: "missions", label: "Missions & Pros" },
  { id: "support", label: "Tickets Support" },
];

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export const PushNotificationsCard: React.FC = () => {
  const { notify, noticeEl } = useNotice();
  const [supported, setSupported] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [activeEndpoint, setActiveEndpoint] = useState<string | null>(null);
  const [topics, setTopics] = useState<string[]>(["all"]);
  const [busy, setBusy] = useState(false);

  const loadState = useCallback(async () => {
    const isOk = typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window;
    setSupported(isOk);
    const [keyRes, subsRes] = await Promise.all([adminPushApi.vapidKey(), adminPushApi.subscriptions()]);
    if (keyRes.ok && keyRes.data) {
      setConfigured(keyRes.data.configured);
      setPublicKey(keyRes.data.publicKey);
    }
    if (!isOk) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        setActiveEndpoint(sub.endpoint);
        const match = subsRes.ok ? subsRes.data?.subscriptions.find((s) => s.endpoint === sub.endpoint) : undefined;
        if (match?.topics?.length) setTopics(match.topics);
      } else {
        setActiveEndpoint(null);
      }
    } catch {
      setActiveEndpoint(null);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const toggleTopic = (id: string) => {
    if (id === "all") {
      setTopics(["all"]);
      return;
    }
    setTopics((prev) => {
      const base = prev.filter((t) => t !== "all");
      const next = base.includes(id) ? base.filter((t) => t !== id) : [...base, id];
      return next.length > 0 ? next : ["all"];
    });
  };

  const subscribe = async () => {
    if (!supported || !publicKey) return;
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        notify("error", "Permission de notification refusée par le navigateur.");
        setBusy(false);
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        notify("error", "Abonnement navigateur incomplet.");
        setBusy(false);
        return;
      }
      const res = await adminPushApi.subscribe({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
        topics,
        userAgent: navigator.userAgent,
      });
      if (!res.ok) notify("error", res.error || "Erreur d'enregistrement Push.");
      else {
        setActiveEndpoint(json.endpoint);
        notify("success", "Notifications Push activées pour cet appareil.");
      }
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Impossible d'activer les notifications Push.");
    } finally {
      setBusy(false);
    }
  };

  const unsubscribe = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      const endpoint = sub?.endpoint || activeEndpoint || undefined;
      if (sub) await sub.unsubscribe();
      await adminPushApi.unsubscribe(endpoint);
      setActiveEndpoint(null);
      notify("success", "Notifications Push désactivées sur cet appareil.");
    } finally {
      setBusy(false);
    }
  };

  const sendTest = async () => {
    setBusy(true);
    const res = await adminPushApi.test();
    setBusy(false);
    if (!res.ok) notify("error", res.error || "Échec du test Push.");
    else notify("success", `Notification test envoyée (${res.data?.sent ?? 0} appareil).`);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
            <BellRing className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-bold text-navy-900">Notifications Push en temps réel</h3>
              <Badge tone={activeEndpoint ? "success" : "neutral"}>{activeEndpoint ? "Activées" : "Inactives"}</Badge>
            </div>
            <p className="text-[12.5px] text-ink-600">
              Recevez les alertes sur votre appareil selon les domaines dont vous êtes responsable.
            </p>
          </div>
        </div>
      </div>

      {noticeEl}

      <div className="flex flex-wrap gap-2">
        {TOPIC_OPTIONS.map((t) => {
          const checked = topics.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleTopic(t.id)}
              className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${
                checked ? "bg-navy-900 text-white" : "bg-slate-100 text-ink-700 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {!supported ? (
        <p className="text-[12.5px] text-ink-500">Ce navigateur ne supporte pas les notifications Web Push.</p>
      ) : !configured ? (
        <p className="text-[12.5px] text-amber-700">
          Clés VAPID non configurées : ajoutez-les dans Paramètres → Intégrations (Notifications Push — VAPID).
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" disabled={busy} onClick={() => void subscribe()}>
            <Bell className="h-4 w-4" /> {activeEndpoint ? "Mettre à jour mes alertes" : "Activer sur cet appareil"}
          </Button>
          {activeEndpoint && (
            <>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => void sendTest()}>
                <Send className="h-3.5 w-3.5" /> Tester
              </Button>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => void unsubscribe()}>
                <BellOff className="h-3.5 w-3.5 text-red-600" /> Désactiver
              </Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
};
