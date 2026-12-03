import React from "react";
import { Mail, MessageCircle } from "lucide-react";
import { store } from "@/shared/state/store";
import { getActiveSystemConfig } from "@/config/system-config";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import { Card, buttonClass } from "@/shared/ui";

/** Carte « Besoin d'une réponse rapide ? » : liens WhatsApp et e-mail du support. */
export const SupportContactCard: React.FC = () => {
  const user = store.currentUser;
  const contacts = getActiveSystemConfig().contacts;
  return (
    <Card className="min-w-0">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
        <MessageCircle className="h-5 w-5" />
      </span>
      <h3 className="mt-3 text-[16px] font-bold text-navy-900">Besoin d'une réponse rapide ?</h3>
      <p className="mt-1 text-[13.5px] text-ink-600">Écrivez-nous directement sur WhatsApp ou par e-mail.</p>
      <div className="mt-4 space-y-2">
        {contacts?.whatsapp && (
          <a
            href={getWhatsAppLink(
              contacts.whatsapp,
              `Bonjour SEN AURA TECH, je suis ${user.fullName || "client"} et j'ai besoin d'aide.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass("primary", "sm", "w-full")}
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp {contacts.whatsapp}
          </a>
        )}
        {(contacts?.supportEmail || contacts?.email) && (
          <a
            href={`mailto:${contacts.supportEmail || contacts.email}`}
            className={buttonClass("outline", "sm", "w-full")}
          >
            <Mail className="h-4 w-4" />
            {contacts.supportEmail || contacts.email}
          </a>
        )}
      </div>
    </Card>
  );
};
