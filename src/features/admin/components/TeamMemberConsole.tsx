/**
 * Console d'administration d'un membre de l'équipe (espace « Équipe ») : bandeau « Vous agissez en tant que … »,
 * seulement les onglets couverts par ses droits (table ADMIN_TAB_RESOURCES de la coque) : à l'entrée, premier onglet
 * permis ; ensuite, un écran hors droits affiche « Vous n'avez pas accès à cette page ». Le serveur revérifie chaque
 * route : masquer un onglet ne protège rien à lui seul.
 */
import React, { useEffect, useState } from "react";
import { Lock } from "lucide-react";
import type { DelegationDTO } from "@/services/api/contract/domains/equipe";
import { ADMIN_TAB_RESOURCES, allowedAdminTabs, useTeamRights } from "@/shared/shell";
import { Button, Card, EmptyState, Notice } from "@/shared/ui";
import { PushNotificationsCard } from "./PushNotificationsCard";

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

/** Écran demandé hors des droits du membre (lien, compteur, retour arrière) : message clair, rien d'autre. */
const NoAccess: React.FC<{ first?: string; onBack: (tab: string) => void }> = ({ first, onBack }) => (
  <Card padding="lg">
    <EmptyState
      icon={<Lock className="h-5 w-5" />}
      title="Vous n'avez pas accès à cette page"
      text="Votre rôle d'équipe ne couvre pas cet écran. Rapprochez-vous du super-administrateur si vous en avez besoin."
    />
    {first && (
      <div className="mt-3 flex justify-center">
        <Button size="sm" variant="outline" onClick={() => onBack(first)}>
          Revenir à mon espace
        </Button>
      </div>
    )}
  </Card>
);

export const TeamMemberConsole: React.FC<TeamMemberConsoleProps> = ({ adminTab, setAdminTab, children }) => {
  const rights = useTeamRights();
  const tabs = allowedAdminTabs(rights, TAB_ORDER);
  const allowed = tabs.includes(adminTab);
  const first = tabs[0];
  // À l'entrée dans l'espace, l'onglet par défaut de l'administration est remplacé par le premier onglet permis ;
  // ensuite, un onglet hors droits affiche « Vous n'avez pas accès à cette page ».
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!rights.loaded || entered) return;
    if (!allowed && first) setAdminTab(first);
    setEntered(true);
  }, [rights.loaded, entered, allowed, first, setAdminTab]);

  return (
    <div className="space-y-5">
      <TeamMemberBanner delegations={rights.delegations} />
      {!rights.loaded && <Notice tone="info">Lecture de vos droits…</Notice>}
      {rights.loaded && entered && (allowed ? children : <NoAccess first={first} onBack={setAdminTab} />)}
      {rights.loaded && allowed && <PushNotificationsCard />}
    </div>
  );
};
