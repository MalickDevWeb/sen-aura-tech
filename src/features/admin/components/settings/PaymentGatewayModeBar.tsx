import React, { useCallback, useEffect, useState } from "react";
import { ArrowRightLeft, ExternalLink } from "lucide-react";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentMethodAdminDTO } from "@/services/api/contract/domains/payments.schemas";
import { forgetPaymentMethods } from "@/shared/components/payment";
import { Badge, Button } from "@/shared/ui";

interface Props {
  operator: "wave" | "orange_money";
  keysConfigured: boolean;
}

export const PaymentGatewayModeBar: React.FC<Props> = ({ operator, keysConfigured }) => {
  const [method, setMethod] = useState<PaymentMethodAdminDTO | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await paymentsApi.adminMethods();
    if (res.ok && res.data) {
      setMethod(res.data.methods.find((m) => m.operator === operator) ?? null);
    }
  }, [operator]);

  useEffect(() => {
    void load();
  }, [load, keysConfigured]);

  const setMode = async (mode: "AUTOMATIQUE" | "MANUEL") => {
    setBusy(true);
    setMessage(null);
    const res = await paymentsApi.updateMethod(operator, {
      enabled: true,
      mode,
      merchantNumber: method?.merchantNumber || "",
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      setMessage(res.error || "Impossible de mettre à jour le mode.");
      return;
    }
    forgetPaymentMethods();
    setMethod(res.data.method);
    setMessage(
      mode === "AUTOMATIQUE"
        ? "Redirection API directe activée pour les clients."
        : "Mode manuel activé.",
    );
  };

  const isAuto = Boolean(method?.enabled && method?.mode === "AUTOMATIQUE");

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-[12.5px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-navy-900">Paiement client :</span>
          <Badge tone={isAuto ? "success" : "neutral"}>
            {isAuto ? "Redirection API directe active" : "Mode manuel"}
          </Badge>
        </div>
        {keysConfigured ? (
          isAuto ? (
            <Button size="sm" variant="outline" loading={busy} onClick={() => void setMode("MANUEL")}>
              <ArrowRightLeft className="h-3.5 w-3.5" /> Revenir en mode manuel
            </Button>
          ) : (
            <Button size="sm" variant="secondary" loading={busy} onClick={() => void setMode("AUTOMATIQUE")}>
              <ExternalLink className="h-3.5 w-3.5" /> Activer la redirection API directe
            </Button>
          )
        ) : (
          <span className="text-ink-500">Enregistrez les clés pour activer la redirection API.</span>
        )}
      </div>
      {message && <p className="mt-1.5 font-medium text-navy-800">{message}</p>}
    </div>
  );
};
