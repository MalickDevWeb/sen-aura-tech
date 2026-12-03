import React from "react";
import { Check, Clock, Copy, MessageCircle } from "lucide-react";
import type { AccountDTO } from "@/services/api/contract/types";
import { Badge, Button } from "@/shared/ui";
import { ROLE_LABELS, sendWhatsApp, type ResetLog } from "./helpers";

interface GeneratedPinCardProps {
  generatedPin: string;
  updatedAccount: AccountDTO;
  copied: boolean;
  onCopy: () => void;
}

/** Nouveau code PIN enregistré, avec copie et envoi par WhatsApp. */
export const GeneratedPinCard: React.FC<GeneratedPinCardProps> = ({ generatedPin, updatedAccount, copied, onCopy }) => (
  <div
    className="flex flex-col gap-4 rounded-2xl border border-gold-300 bg-gold-50 p-5 md:flex-row md:items-center md:justify-between"
    role="status"
  >
    <div>
      <p className="text-[12.5px] font-semibold text-gold-800">Nouveau code PIN enregistré</p>
      <div className="mt-1 flex items-center gap-3">
        <span className="rounded-xl border border-gold-300 bg-surface px-4 py-1.5 text-[30px] font-extrabold tracking-[0.3em] text-navy-900">
          {generatedPin}
        </span>
        <Button variant="ghost" size="icon" onClick={onCopy} aria-label="Copier le code PIN">
          {copied ? <Check className="h-4 w-4 text-success-500" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
      <p className="mt-1 text-[12.5px] text-ink-600">
        Compte : <strong className="text-navy-900">{updatedAccount.fullName}</strong> ({updatedAccount.phone}) ·{" "}
        {ROLE_LABELS[updatedAccount.role] ?? updatedAccount.role}
      </p>
    </div>
    <Button
      icon={<MessageCircle className="h-4 w-4" />}
      onClick={() =>
        sendWhatsApp(updatedAccount.fullName, updatedAccount.cleanPhone, generatedPin, updatedAccount.role)
      }
    >
      Envoyer par WhatsApp
    </Button>
  </div>
);

/** Historique des réinitialisations de la session. */
export const ResetLogList: React.FC<{ resetLogs: ResetLog[] }> = ({ resetLogs }) => (
  <div>
    <h4 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-navy-900">
      <Clock className="h-4 w-4 text-gold-600" aria-hidden="true" /> Réinitialisations de cette session (
      {resetLogs.length})
    </h4>
    <ul className="divide-y divide-ink-100 rounded-2xl border border-ink-100">
      {resetLogs.map((log) => (
        <li key={log.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy-900">{log.fullName}</span>
            <span className="block text-ink-600">
              {log.phone} · {log.timestamp}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <Badge tone="gold">{log.newPin}</Badge>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Renvoyer le code à ${log.fullName} par WhatsApp`}
              onClick={() => sendWhatsApp(log.fullName, log.phone, log.newPin, log.role)}
            >
              <MessageCircle className="h-4 w-4" />
            </Button>
          </span>
        </li>
      ))}
    </ul>
  </div>
);
