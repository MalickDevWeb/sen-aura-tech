/**
 * Console d'administration d'un membre de l'équipe (espace « Équipe ») : bandeau « Vous agissez en tant que … »,
 * seulement les onglets couverts par ses droits (table ADMIN_TAB_RESOURCES de la coque), retour au premier onglet
 * permis sinon. Le serveur revérifie chaque route : masquer un onglet ne protège rien à lui seul.
 */
import React, { useEffect } from "react";
import type { DelegationDTO } from "@/services/api/contract/domains/equipe";
import { ADMIN_TAB_RESOURCES, allowedAdminTabs, useTeamRights } from "@/shared/shell";
import { Notice } from "@/shared/ui";

const TAB_ORDER = Object.keys(ADMIN_TAB_RESOURCES);

const roleWithScope = (d: DelegationDTO) => {
  const scope = d.scope.label ?? (d.scope.type === "ALL" ? "Tout" : (d.scope.value ?? d.scope.type));
  return `${d.roleName} (${scope.charAt(0).toLowerCase()}${scope.slice(1)})`;
};

/** Bandeau de l'espace « Équipe » : rôle(s) actif(s), ou rôle suspendu / terminé. */
export const TeamMemberBanner: React.FC<{ delegations: DelegationDTO[] }> = ({ delegations }) => {
  const active = delegations.filter((d) => d.status === "ACTIVE");
  if (active.length)
    return (
      <Notice tone="info" title={`Vous agissez en tant que : ${active.map(roleWithScope).join(" · ")}`}>
        Chaque action est enregistrée dans le journal au titre de ce rôle.
      </Notice>
    );
  if (delegations.some((d) => d.status === "SUSPENDUE"))
    return (
      <Notice tone="warning" title="Votre rôle est suspendu">
        Vos droits d'équipe sont en pause. Rapprochez-vous du super-administrateur pour les retrouver.
      </Notice>
    );
  return (
    <Notice tone="warning" title="Aucun rôle d'équipe en cours">
      Votre rôle a pris fin ; votre compte reste intact.
    </Notice>
  );
};

interface TeamMemberConsoleProps {
  adminTab: string;
  setAdminTab: (tab: string) => void;
  children: React.ReactNode;
}

export const TeamMemberConsole: React.FC<TeamMemberConsoleProps> = ({ adminTab, setAdminTab, children }) => {
  const rights = useTeamRights();
  const tabs = allowedAdminTabs(rights, TAB_ORDER);
  const allowed = tabs.includes(adminTab);
  const first = tabs[0];

  useEffect(() => {
    if (rights.loaded && !allowed && first) setAdminTab(first);
  }, [rights.loaded, allowed, first, setAdminTab]);

  return (
    <div className="space-y-5">
      <TeamMemberBanner delegations={rights.delegations} />
      {!rights.loaded && <Notice tone="info">Lecture de vos droits…</Notice>}
      {rights.loaded && allowed && children}
    </div>
  );
};
