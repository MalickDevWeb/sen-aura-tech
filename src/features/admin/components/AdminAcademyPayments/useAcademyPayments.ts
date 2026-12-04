/** Academy (admin) : chargement des encaissements / retraits en attente et décisions associées. */
import { useCallback, useEffect, useState } from "react";
import { adminApi, fieldErrorsOf } from "@/services/api/endpoints/admin";
import {
  enrollmentDecisionSchema,
  type AdminEnrollmentDTO,
  type AdminTrainerPayoutDTO,
} from "@/services/api/contract/domains/admin";
import { formatCurrency } from "@/config/constants";
import { validate } from "@/shared/validation";
import type { useNotice } from "@/shared/ui";

type Notify = ReturnType<typeof useNotice>["notify"];

export function useAcademyPayments(currency: "FCFA" | "EUR", notify: Notify) {
  const [enrollments, setEnrollments] = useState<AdminEnrollmentDTO[]>([]);
  const [payouts, setPayouts] = useState<AdminTrainerPayoutDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState<{ payout: AdminTrainerPayoutDTO; decision: "PAYE" | "REJETE" } | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    const [e, p] = await Promise.all([
      adminApi.listAcademyEnrollments("EN_ATTENTE"),
      adminApi.listTrainerPayouts("EN_ATTENTE"),
    ]);
    if (e.ok) setEnrollments(e.data?.enrollments ?? []);
    if (p.ok) setPayouts(p.data?.payouts ?? []);
    setError(e.ok && p.ok ? null : e.error || p.error || "Données indisponibles.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const decideEnrollment = async (e: AdminEnrollmentDTO, decision: "VALIDER" | "REFUSER") => {
    const checked = validate(enrollmentDecisionSchema, { decision });
    if (!checked.ok) return notify("error", checked.errors.decision || "Décision invalide.");
    const res = await adminApi.decideEnrollment(e.id, checked.data.decision);
    if (!res.ok) return notify("error", `${e.studentName} : ${res.error}`);
    setEnrollments((list) => list.filter((x) => x.id !== e.id));
    notify(
      "success",
      decision === "VALIDER"
        ? `Paiement de ${e.studentName} enregistré pour « ${e.courseTitle} ».`
        : `Inscription de ${e.studentName} annulée.`,
    );
  };

  /** Décision transmise à paiements (TraiterReversement) : PAYE avec référence, ou REJETE avec motif. */
  const processPayout = async (
    _v: Record<string, string>,
    data: { decision: "PAYE" | "REJETE"; transactionRef?: string; note?: string },
  ) => {
    const p = deciding?.payout;
    if (!p) return;
    const res = await adminApi.processTrainerPayout(p.id, data);
    if (!res.ok) {
      // 409 « déjà traitée » (par une autre route ou un autre admin) : la liste est relue.
      if (res.status === 409 && !fieldErrorsOf(res)) void reload();
      return { error: res.error || "Décision non enregistrée.", fieldErrors: fieldErrorsOf(res) };
    }
    setPayouts((list) => list.filter((x) => x.id !== p.id));
    const who = p.trainerName ?? "le formateur";
    notify(
      "success",
      data.decision === "PAYE"
        ? `Retrait de ${formatCurrency(p.amountFCFA, currency)} versé à ${who} (réf. ${data.transactionRef}).`
        : `Demande de retrait de ${who} refusée : le montant redevient disponible.`,
    );
  };

  return {
    enrollments,
    payouts,
    loading,
    error,
    deciding,
    setDeciding,
    reload,
    decideEnrollment,
    processPayout,
  };
}
