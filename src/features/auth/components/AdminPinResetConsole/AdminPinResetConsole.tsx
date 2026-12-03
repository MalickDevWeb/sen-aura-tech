/**
 * Réinitialisation du code PIN d'un utilisateur par l'administrateur (POST /api/admin/users/reset-pin via
 * `adminApi.resetPin`), puis envoi du nouveau code par WhatsApp. Le code est généré par le serveur ;
 * le formulaire valide avec `adminResetPinSchema` (même schéma que le serveur).
 * Une seule implémentation : carte autonome (paramètres) ou contenu de fenêtre (`embedded`, onglet Comptes).
 */
import React, { useRef, useState } from "react";
import { KeyRound, RefreshCw } from "lucide-react";
import type { AccountDTO, UserRole } from "@/services/api/contract/types";
import { adminResetPinSchema } from "@/services/api/contract/domains/admin";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import { sanitizeSenegalPhoneInput, formatSenegalPhone, detectSenegalCarrier } from "@/shared/utils/phoneValidator";
import { useValidatedForm } from "@/shared/validation";
import { Button, Card, PhoneInput } from "@/shared/ui";
import type { ResetLog } from "./helpers";
import { GeneratedPinCard, ResetLogList } from "./AdminPinResetResults";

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
        <GeneratedPinCard
          generatedPin={generatedPin}
          updatedAccount={updatedAccount}
          copied={copied}
          onCopy={handleCopyPin}
        />
      )}

      {resetLogs.length > 0 && <ResetLogList resetLogs={resetLogs} />}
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
