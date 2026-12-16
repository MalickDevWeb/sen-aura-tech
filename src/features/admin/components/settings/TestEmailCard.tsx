import React, { useState } from "react";
import { Send } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { request } from "@/services/api/transport";
import { Button, Card, Input, useNotice } from "@/shared/ui";

export const TestEmailCard: React.FC = () => {
  const config = useSystemConfig();
  const { notify, noticeEl } = useNotice();
  const [to, setTo] = useState(config.notifications.adminNotificationEmail || "");
  const [sending, setSending] = useState(false);

  const sendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = to.trim().toLowerCase();
    if (!target) return notify("error", "Saisissez une adresse e-mail de destination.");
    setSending(true);
    const res = await request<{ message?: string }>("POST", "/api/email/send", {
      body: {
        to: target,
        subject: "SEN AURA TECH — Test de configuration Brevo",
        body: [
          "Ceci est un e-mail de test envoyé depuis votre tableau de bord Admin.",
          "Statut : Configuration Brevo opérationnelle",
          `Destinataire : ${target}`,
          "https://www.senauratech.com/tableau-de-bord",
        ].join("\n"),
      },
    });
    setSending(false);
    if (!res.ok) notify("error", res.error || "Impossible d'envoyer l'e-mail de test.");
    else notify("success", res.data?.message || `E-mail de test envoyé vers ${target}.`);
  };

  return (
    <Card>
      <form onSubmit={sendTest} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            label="Tester l'envoi d'e-mail (Brevo / Resend)"
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="admin@senauratech.com"
          />
        </div>
        <Button type="submit" variant="secondary" disabled={sending}>
          <Send className="h-4 w-4" /> {sending ? "Envoi..." : "Envoyer un test"}
        </Button>
      </form>
      <div className="mt-2">{noticeEl}</div>
    </Card>
  );
};
