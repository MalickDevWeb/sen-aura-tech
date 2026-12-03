/**
 * Réinitialisation du code PIN d'un utilisateur par l'administrateur (POST /api/admin/users/reset-pin via
 * `adminApi.resetPin`), puis envoi du nouveau code par WhatsApp. Le code est généré par le serveur ;
 * le formulaire valide avec `adminResetPinSchema` (même schéma que le serveur).
 * Une seule implémentation : carte autonome (paramètres) ou contenu de fenêtre (`embedded`, onglet Comptes).
 */
import React, { useRef, useState } from "react";
import { Check, Clock, Copy, KeyRound, MessageCircle, RefreshCw } from "lucide-react";
import { getWhatsAppLink, generateResetPinWhatsAppMsg } from "@/services/notifications/whatsappHelper";
import type { AccountDTO, UserRole } from "@/services/api/contract/types";
import { adminResetPinSchema } from "@/services/api/contract/domains/admin";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import { sanitizeSenegalPhoneInput, formatSenegalPhone, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { useValidatedForm } from "@/shared/validation";
import { Badge, Button, Card, PhoneInput } from "@/shared/ui";

interface ResetLog {
  id: string;
  phone: string;
  fullName: string;
  newPin: string;
  role: UserRole;
  timestamp: string;
}

const ROLE_LABELS: Record<string, string> = {
  CLIENT: "Client",
  PROFESSIONAL: "Prestataire pro",
  FORMATEUR: "Formateur",
  VENDEUR: "Vendeur",
  AMBASSADOR: "Ambassadeur",
  ADMIN: "Administrateur",
};

interface AdminPinResetConsoleProps {
  /** Rendu sans carte ni titre (dans un Dialog) */
  embedded?: boolean;
  initialPhone?: string;
  /** Nom affiché avant la réinitialisation (le serveur renvoie ensuite le compte exact). */
  initialName?: string;
  /** @deprecated le rôle vient du compte renvoyé par le serveur */
  initialRole?: UserRole;
  /** Appelé après une réinitialisation confirmée par le serveur. */
  onReset?: (account: AccountDTO) => void;
}

export const AdminPinResetConsole: React.FC<AdminPinResetConsoleProps> = ({
  embedded,
  initialPhone = "",
  initialName = "",
  onReset,
}) => {
  const [phone, setPhone] = useState(() => formatSenegalPhone(sanitizeSenegalPhoneInput(initialPhone)));
  const [generatedPin, setGeneratedPin] = useState<string | null>(null);
  const [updatedAccount, setUpdatedAccount] = useState<AccountDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [resetLogs, setResetLogs] = useState<ResetLog[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const form = useValidatedForm(adminResetPinSchema);

  const carrier = detectSenegalCarrier(sanitizeSenegalPhoneInput(phone));

  const handleGenerateAndReset = async () => {
    setError("");
    await form.submit(
      { phone },
      async (data) => {
        setIsLoading(true);
        try {
          const res = await adminApi.resetPin({ phone: data.phone });
          if (!res.ok || !res.data?.newPin || !res.data.account) {
            setGeneratedPin(null);
            setUpdatedAccount(null);
            const fieldErrors = fieldErrorsOf(res);
            if (fieldErrors) form.setServerErrors(fieldErrors);
            else setError(res.error || "La réinitialisation a été refusée par le serveur.");
            return;
          }
          const { account, newPin } = res.data;
          setGeneratedPin(newPin);
          setUpdatedAccount(account);
          onReset?.(account);
          setResetLogs((logs) => [
            {
              id: `log-${Date.now()}`,
              phone: account.phone,
              fullName: account.fullName,
              newPin,
              role: account.role,
              timestamp: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
            },
            ...logs.slice(0, 19),
          ]);
        } finally {
          setIsLoading(false);
        }
      },
      rootRef.current,
    );
  };

  const handleCopyPin = () => {
    if (!generatedPin) return;
    navigator.clipboard?.writeText(generatedPin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sendWhatsApp = (name: string, phoneNumber: string, pin: string, r: UserRole) => {
    window.open(
      getWhatsAppLink(phoneNumber, generateResetPinWhatsAppMsg(name, phoneNumber, pin, r)),
      "_blank",
      "noopener,noreferrer",
    );
  };

  const body = (
    <div ref={rootRef} className="space-y-5">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void handleGenerateAndReset();
        }}
        className="space-y-4"
      >
        <PhoneInput
          name="phone"
          label="Téléphone de l'utilisateur"
          required
          value={phone}
          maxLength={12}
          hint={
            initialName ? `Compte : ${initialName}` : carrier ? `Opérateur : ${carrier.name}` : "Numéro à 9 chiffres"
          }
          error={form.errors.phone || undefined}
          onChange={(e) => {
            setPhone(formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)));
            form.clearError("phone");
          }}
        />

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-[13.5px] text-navy-900"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="secondary"
            icon={<KeyRound className="h-4 w-4" />}
            loading={isLoading}
            disabled={!phone.trim()}
          >
            Générer un nouveau code PIN
          </Button>
          {generatedPin && (
            <Button
              variant="outline"
              icon={<RefreshCw className="h-4 w-4" />}
              disabled={isLoading}
              onClick={() => void handleGenerateAndReset()}
            >
              Régénérer
            </Button>
          )}
        </div>
      </form>

      {generatedPin && updatedAccount && (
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
              <Button variant="ghost" size="icon" onClick={handleCopyPin} aria-label="Copier le code PIN">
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
      )}

      {resetLogs.length > 0 && (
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
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <Card padding="lg">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-[16px] font-bold text-navy-900">Réinitialisation des codes PIN</h3>
          <p className="mt-0.5 text-[13.5px] text-ink-600">
            Traitez une demande de code oublié : un nouveau code est enregistré puis envoyé par WhatsApp.
          </p>
        </div>
      </div>
      {body}
    </Card>
  );
};
