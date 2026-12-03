/**
 * Outils « projets partenaires » de l'onglet Partenaires (admin) : fenêtre des projets d'un partenaire et
 * formulaire « Nouveau projet » (POST /api/v1/partenaires/admin/projets, commission absente = barème).
 */
import { useState } from "react";
import { partnerProjectCreateSchema } from "@/services/api/contract/domains/partenaires-v1";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { partnersApi } from "@/services/api/endpoints/partners";
import { AdminFormDialog, type AdminSubmitResult } from "../../AdminFormDialog";
import { PartnerProjectsDialog } from "./PartnerProjectsDialog";
import { projectFields } from "./projectForm";

type Notify = (tone: "success" | "error", text: string) => void;

export function usePartnerProjectTools(partners: PartnerDTO[], notify: Notify) {
  const [projectsOf, setProjectsOf] = useState<PartnerDTO | null>(null);
  const [createFor, setCreateFor] = useState<string | null>(null);

  const submit = async (_values: unknown, data: Parameters<typeof partnersApi.createProject>[0]) => {
    const res = await partnersApi.createProject(data);
    if (!res.ok || !res.data?.project)
      return { error: `Projet non enregistré : ${res.error}`, fieldErrors: res.data?.fieldErrors } as AdminSubmitResult;
    const project = res.data.project;
    const partner = partners.find((p) => p.id === project.partnerId);
    notify("success", `Projet ${project.id} enregistré pour ${partner?.companyName || project.partnerId}.`);
  };

  const dialogs = (
    <>
      <PartnerProjectsDialog
        partner={projectsOf}
        onClose={() => setProjectsOf(null)}
        onCreate={(p) => {
          // Une seule fenêtre à la fois : la liste se ferme, le formulaire s'ouvre.
          setProjectsOf(null);
          setCreateFor(p.id);
        }}
      />
      <AdminFormDialog
        open={createFor !== null}
        onClose={() => setCreateFor(null)}
        title="Nouveau projet partenaire"
        description="Le projet démarre « En cours » : la commission est prévisionnelle jusqu'au paiement du client."
        fields={projectFields(partners)}
        initial={createFor ? { partnerId: createFor } : undefined}
        schema={partnerProjectCreateSchema}
        submitLabel="Enregistrer le projet"
        onSubmit={submit}
      />
    </>
  );

  return {
    /** Sans partenaire : le premier partenaire validé est proposé. */
    openCreate: (p?: PartnerDTO) => setCreateFor(p?.id ?? ""),
    openProjects: (p: PartnerDTO) => setProjectsOf(p),
    dialogs,
  };
}
