/** Paiements (admin) → Moyens de paiement : configuration d'UN opérateur (activation, mode, numéro marchand). */
import React, { useEffect, useState } from "react";
import { useCan } from "@/shared/shell";
import { KeyRound, Save } from "lucide-react";
import { IS_MOCK_API } from "@/services/api";
import { paymentsApi } from "@/services/api/endpoints/payments";
import { fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  paymentMethodUpdateSchema,
  type CollectionMode,
  type PaymentMethodAdminDTO,
} from "@/services/api/contract/domains/payments.schemas";
import { Badge, Button, Card, CardHeader, Notice, PhoneInput, Select } from "@/shared/ui";
import { ToggleField } from "@/shared/components/workspace/SpaceKit";
import { forgetPaymentMethods } from "@/shared/components/payment";
import { useValidatedForm } from "@/shared/validation";

const MODE_OPTIONS = [
  { value: "MANUEL", label: "Manuel : numéro marchand, validation par l'admin" },
  { value: "AUTOMATIQUE", label: "Automatique : page de l'opérateur, rappel signé" },
];
const national = (p?: string) => (p || "").replace(/^\s*\+?221\s*/, "");

export const PaymentMethodCard: React.FC<{
  method: PaymentMethodAdminDTO;
  onSaved: (m: PaymentMethodAdminDTO, message: string) => void;
}> = ({ method, onSaved }) => {
  const [enabled, setEnabled] = useState(method.enabled);
  const [mode, setMode] = useState<CollectionMode>(method.mode);
  const [merchant, setMerchant] = useState(national(method.merchantNumber));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(paymentMethodUpdateSchema);
  const canEdit = useCan("paiements.moyens", "modifier");

  useEffect(() => {
    setEnabled(method.enabled);
    setMode(method.mode);
    setMerchant(national(method.merchantNumber));
  }, [method]);

  const save = () =>
    submit({ enabled, mode, merchantNumber: merchant }, async (data) => {
      setBusy(true);
      setError(null);
      const res = await paymentsApi.updateMethod(method.operator, data);
      setBusy(false);
      if (!res.ok || !res.data) {
        setServerErrors(fieldErrorsOf(res));
        return setError(res.error || "Configuration non enregistrée.");
      }
      forgetPaymentMethods();
      onSaved(
        res.data.method,
        `${method.label} : ${data.enabled ? `activé en mode ${data.mode === "AUTOMATIQUE" ? "automatique" : "manuel"}` : "désactivé"}.`,
      );
    });

  return (
    <Card padding="lg">
      <CardHeader
        title={method.label}
        action={
          <Badge tone={method.keysConfigured ? "success" : "neutral"}>
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            {method.keysConfigured
              ? `Clés configurées${IS_MOCK_API ? " (opérateur simulé, démo)" : ""}`
              : "Clés non configurées"}
          </Badge>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <ToggleField
          label="Proposé aux clients"
          checked={enabled}
          onChange={setEnabled}
          onText="Activé"
          offText="Désactivé"
        />
        <Select
          label="Mode d'encaissement"
          name="mode"
          value={mode}
          options={MODE_OPTIONS}
          error={errors.mode}
          onChange={(e) => {
            setMode(e.target.value as CollectionMode);
            clearError("mode");
          }}
        />
        <PhoneInput
          label="Numéro marchand (mode manuel)"
          name="merchantNumber"
          value={merchant}
          error={errors.merchantNumber}
          onChange={(e) => {
            setMerchant(e.target.value);
            clearError("merchantNumber");
          }}
        />
      </div>
      {!method.keysConfigured && (
        <p className="mt-3 text-[12.5px] text-ink-600">
          Mode automatique indisponible : renseignez les clés de {method.label} dans l'environnement du serveur (voir
          api/.env.example), puis redémarrez-le.
        </p>
      )}
      {error && (
        <Notice tone="error" className="mt-3">
          {error}
        </Notice>
      )}
      {canEdit && (
        <div className="mt-4 flex justify-end">
          <Button icon={<Save className="h-4 w-4" />} loading={busy} onClick={() => void save()}>
            Enregistrer
          </Button>
        </div>
      )}
    </Card>
  );
};
