/**
 * Réinitialisation administrative du code PIN d'un utilisateur (`adminApi.resetPin`, PIN généré par le serveur),
 * puis envoi du nouveau code par WhatsApp. Le message n'est ouvert que si le serveur a confirmé la réinitialisation.
 * Le numéro est revalidé avec `adminResetPinSchema` (même schéma que le serveur) avant l'envoi.
 */
import React, { useState } from "react";
import { MessageCircle } from "lucide-react";
import { getWhatsAppLink, generateResetPinWhatsAppMsg } from "@/services/notifications/whatsappHelper";
import { adminResetPinSchema } from "@/services/api/contract/domains/admin";
import { adminApi } from "@/services/api/endpoints/admin";
import { validate } from "@/shared/validation";
import { Button } from "@/shared/ui";

export function ResetUserPinButton({
  user,
  onUpdateUserPin,
}: {
  user: any;
  onUpdateUserPin?: (id: string, newPin: string) => void;
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  const handleResetAndSendWhatsApp = async () => {
    const checked = validate(adminResetPinSchema, { phone: String(user?.phone || user?.whatsapp || "") });
    if (!checked.ok) {
      setError(checked.errors.phone || "Numéro de téléphone invalide pour cet utilisateur.");
      return;
    }
    setIsProcessing(true);
    setError("");
    try {
      const res = await adminApi.resetPin({ phone: checked.data.phone });
      if (!res.ok || !res.data?.newPin || !res.data.account) {
        setError(res.error || "Réinitialisation impossible.");
        return;
      }
      const { account, newPin } = res.data;
      onUpdateUserPin?.(user?.id || account.id, newPin);
      window.open(
        getWhatsAppLink(
          account.cleanPhone,
          generateResetPinWhatsAppMsg(account.fullName, account.cleanPhone, newPin, account.role),
        ),
        "_blank",
        "noopener,noreferrer",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        size="sm"
        variant="soft"
        loading={isProcessing}
        icon={<MessageCircle className="h-4 w-4" />}
        onClick={handleResetAndSendWhatsApp}
        title="Générer un nouveau code PIN et l'envoyer par WhatsApp"
      >
        Réinitialiser le PIN
      </Button>
      {error && (
        <span role="alert" className="text-[12px] text-danger-500">
          {error}
        </span>
      )}
    </span>
  );
}
