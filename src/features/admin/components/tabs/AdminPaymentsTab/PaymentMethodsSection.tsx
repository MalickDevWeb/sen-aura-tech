/**
 * Paiements (admin) → Moyens de paiement : Wave et Orange Money activables sans toucher au code.
 * Les clés API restent dans l'environnement du serveur ; l'écran n'en lit que l'état (configurées ou non).
 */
import React, { useCallback, useEffect, useState } from "react";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentMethodAdminDTO } from "@/services/api/contract/domains/payments.schemas";
import { Button, Notice, useNotice } from "@/shared/ui";
import { PaymentMethodCard } from "./PaymentMethodCard";

export const PaymentMethodsSection: React.FC = () => {
  const { notify, noticeEl } = useNotice();
  const [methods, setMethods] = useState<PaymentMethodAdminDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const res = await paymentsApi.adminMethods();
    if (res.ok) setMethods(res.data?.methods ?? []);
    setError(res.ok ? null : res.error || "Configuration indisponible.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="space-y-4">
      {noticeEl}
      <Notice tone="info" title="Comment ça marche">
        Manuel : le client paie au numéro marchand et vous confirmez le paiement dans « Encaissements ». Automatique :
        le client est redirigé vers la page de l'opérateur et le paiement se confirme seul, par le rappel signé de
        l'opérateur. Le mode automatique demande les clés API de l'opérateur sur le serveur.
      </Notice>
      {error && (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="outline" onClick={reload}>
              Réessayer
            </Button>
          }
        >
          {error}
        </Notice>
      )}
      {loading && !methods.length && <p className="text-[14px] text-ink-600">Chargement…</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {methods.map((m) => (
          <PaymentMethodCard
            key={m.operator}
            method={m}
            onSaved={(saved, message) => {
              setMethods((list) => list.map((x) => (x.operator === saved.operator ? saved : x)));
              notify("success", message);
            }}
          />
        ))}
      </div>
    </div>
  );
};
