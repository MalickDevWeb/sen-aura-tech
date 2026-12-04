/**
 * Garde d'affichage des droits d'équipe : ce que le rôle ne permet pas n'apparaît pas (ni grisé, ni désactivé).
 *   <Can resource="devis.devis" action="modifier"><Button…/></Can>
 *   <Can superAdmin>…</Can>                       action sans permission d'équipe (super-administrateur seul)
 *   <Can resource="academy.inscriptions" action="lire" fallback={…}>…</Can>
 * Affichage seulement : le serveur refuse de toute façon (403 « Votre rôle ne permet pas cette action. »).
 */
import type React from "react";
import type { TeamAction } from "@/services/api/contract/domains/equipe";
import { useRights } from "@/shared/state/team-rights";

type CanProps = { children: React.ReactNode; fallback?: React.ReactNode } & (
  { resource: string; action: TeamAction; superAdmin?: never } | { superAdmin: true; resource?: never; action?: never }
);

// Sans JSX (fichier .ts du contrat de la coque, lu aussi par les tests sans compilateur React).
export const Can: React.FC<CanProps> = ({ children, fallback = null, ...spec }) => {
  const { ok } = useRights({ ok: spec.superAdmin ? "superAdmin" : [spec.resource!, spec.action!] });
  return ok ? children : fallback;
};
