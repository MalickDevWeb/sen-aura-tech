/** Programme Ambassadeurs (admin) : fenêtres ouvertes, exécution des appels API et changement d'étape d'un prospect. */
import type React from "react";
import { useMemo, useState } from "react";
import { useNotice } from "@/shared/ui";
import type { AmbassadorApplicationDTO, AmbassadorProspectDTO, AmbassadorPayoutDTO } from "@/services/api/contracts";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";
import type { AdminActionResult } from "../../types";

/** Matricule suivant libre (SAT-AMB-NNNN), proposé à la validation ; le serveur garantit l'unicité (409). */
function nextMatricule(apps: AmbassadorApplicationDTO[]): string {
  const max = apps.reduce((m, a) => Math.max(m, Number(/^SAT-AMB-(\d+)$/.exec(a.ambassadorCode || "")?.[1] || 0)), 0);
  return `SAT-AMB-${String(max + 1).padStart(4, "0")}`;
}

export function useAdminActions(
  applications: AmbassadorApplicationDTO[],
  prospects: AmbassadorProspectDTO[],
  fetchAllData: () => unknown,
  removeApplication: (id: string) => void,
) {
  const { notify, noticeEl } = useNotice(6000);

  const [detailsApp, setDetailsApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [validatingApp, setValidatingApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [rejectingApp, setRejectingApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [suspendingApp, setSuspendingApp] = useState<AmbassadorApplicationDTO | null>(null);
  const [signingProspect, setSigningProspect] = useState<AmbassadorProspectDTO | null>(null);
  /** Étape demandée à la signature : « Projet signé » ou directement « Payé » (commission validée). */
  const [signingStatus, setSigningStatus] = useState<"PROJET_SIGNE" | "PAYE">("PROJET_SIGNE");
  const [createOpen, setCreateOpen] = useState(false);
  const [processingPayout, setProcessingPayout] = useState<AmbassadorPayoutDTO | null>(null);
  const suggestedCode = useMemo(() => nextMatricule(applications), [applications]);

  /**
   * Exécute un appel API ; en cas de succès : message, fermeture et rechargement. Jamais de faux succès.
   * `okAction` : bouton placé dans le bandeau de succès (ex. « Prévenir sur WhatsApp »).
   */
  const act = async <D extends { message?: string } | null>(
    call: () => Promise<AdminActionResult & { data: D }>,
    okMsg: (data: D) => string,
    onOk?: () => void,
    okAction?: (data: D) => React.ReactNode,
  ): Promise<AdminActionResult> => {
    const res = await call();
    if (res.ok) {
      onOk?.();
      notify("success", okMsg(res.data), okAction?.(res.data));
      void fetchAllData();
    }
    return res;
  };

  const handleChangeStatus = async (id: string, status: string) => {
    const p = prospects.find((x) => x.id === id);
    if ((status === "PROJET_SIGNE" || status === "PAYE") && p && p.status !== "PROJET_SIGNE" && p.status !== "PAYE") {
      // Signature : montant + taux à saisir (génère la commission) ; « Payé » valide aussi la commission.
      setSigningStatus(status === "PAYE" ? "PAYE" : "PROJET_SIGNE");
      return setSigningProspect(p);
    }
    const res = await act(
      () => ambassadorsApi.setProspectStatus(id, { status: status as never }),
      (d) => d?.message || "Étape du prospect mise à jour.",
    );
    if (!res.ok) notify("error", res.error || "L'étape n'a pas pu être mise à jour.");
  };

  const deleteApplication = (id: string, confirmationPin: string) =>
    act(
      () => ambassadorsApi.deleteApplication(id, confirmationPin),
      (data) => data?.message || "Candidature déplacée dans la corbeille.",
      () => removeApplication(id),
    );

  const deleteProspect = (id: string, confirmationPin: string) =>
    act(
      () => ambassadorsApi.deleteProspect(id, confirmationPin),
      (data) => data?.message || "Prospect déplacé dans la corbeille.",
    );

  return {
    notify,
    noticeEl,
    detailsApp,
    setDetailsApp,
    validatingApp,
    setValidatingApp,
    rejectingApp,
    setRejectingApp,
    suspendingApp,
    setSuspendingApp,
    signingProspect,
    setSigningProspect,
    signingStatus,
    createOpen,
    setCreateOpen,
    processingPayout,
    setProcessingPayout,
    suggestedCode,
    act,
    handleChangeStatus,
    deleteApplication,
    deleteProspect,
  };
}
