/**
 * Suivi d'un paiement après le retour de l'opérateur : relit GET /api/v1/paiements/paiements/{id} toutes les
 * 3 s jusqu'à un statut final (confirmé, échoué, annulé…), au plus 90 s ; ensuite, « Vérifier » relance une lecture.
 */
import { useCallback, useEffect, useState } from "react";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { PaymentDTO } from "@/services/api/contract/domains/payments.schemas";

const POLL_MS = 3000;
const MAX_WAIT_MS = 90_000;

/** `poll` faux : une seule lecture (page de l'opérateur simulé). */
export function usePaymentTracking(id: string, phone?: string, poll = true) {
  const [payment, setPayment] = useState<PaymentDTO | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    setChecking(true);
    const r = await paymentsApi.get(id, phone);
    setChecking(false);
    if (r.ok && r.data) {
      setPayment(r.data.payment);
      setError(null);
      return r.data.payment.status;
    }
    setError({ status: r.status, message: r.error || "Paiement introuvable." });
    return null;
  }, [id, phone]);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      const status = await check();
      if (!alive || !poll || status !== "EN_ATTENTE") return; // statut final, ou erreur : on s'arrête
      if (Date.now() - started >= MAX_WAIT_MS) return setTimedOut(true);
      timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id, check, poll]);

  return { payment, error, timedOut, checking, check };
}
