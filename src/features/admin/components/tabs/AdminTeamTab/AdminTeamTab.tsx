/**
 * Administration → Équipe (super-administrateur seulement) : membres et leurs délégations, rôles sur mesure
 * (grille ressource × action), activité de chaque membre. Contrat : contract/domains/equipe.ts.
 */
import React, { useState } from "react";
import { History, KeyRound, UsersRound } from "lucide-react";
import { Button, Card, CardHeader, Tabs, useNotice } from "@/shared/ui";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { ActivityPanel } from "./ActivityPanel";
import { MembersPanel } from "./MembersPanel";
import { RolesPanel } from "./RolesPanel";
import { useTeamData } from "./useTeamData";

type TeamSection = "members" | "roles" | "activity";

export const AdminTeamTab: React.FC = () => {
  const [section, setSection] = useState<TeamSection>("members");
  const data = useTeamData();
  const { notify, noticeEl } = useNotice();
  const { confirm, confirmDialog } = useAdminConfirm();
  const active = data.members.filter((m) => m.delegations.some((d) => d.status === "ACTIVE")).length;

  return (
    <div className="space-y-5">
      {noticeEl}
      <Card padding="lg">
        <CardHeader
          title="Équipe SEN AURA TECH"
          action={
            <Button size="sm" variant="ghost" loading={data.loading} onClick={() => void data.reload()}>
              Actualiser
            </Button>
          }
        />
        <p className="-mt-2 mb-4 text-[13.5px] text-ink-600">
          {active} personne{active > 1 ? "s" : ""} active{active > 1 ? "s" : ""} · {data.roles.length} rôle
          {data.roles.length > 1 ? "s" : ""}. Chaque membre garde son compte et voit en plus l'espace « Équipe », limité
          à ses droits ; le serveur refuse tout le reste. Équipe, sécurité, barèmes et clés de paiement restent réservés
          au super-administrateur.
        </p>
        {data.error && (
          <p
            role="alert"
            className="mb-4 rounded-2xl border border-danger-500/40 bg-danger-500/10 p-4 text-[13.5px] text-navy-900"
          >
            Équipe indisponible : {data.error}
          </p>
        )}
        <Tabs<TeamSection>
          className="mb-5"
          value={section}
          onChange={setSection}
          items={[
            { id: "members", label: "Membres", icon: <UsersRound className="h-4 w-4" aria-hidden="true" /> },
            { id: "roles", label: "Rôles", icon: <KeyRound className="h-4 w-4" aria-hidden="true" /> },
            { id: "activity", label: "Activité", icon: <History className="h-4 w-4" aria-hidden="true" /> },
          ]}
        />
        <div role="tabpanel" aria-label={{ members: "Membres", roles: "Rôles", activity: "Activité" }[section]}>
          {section === "members" && <MembersPanel data={data} notify={notify} />}
          {section === "roles" && <RolesPanel data={data} notify={notify} confirm={confirm} />}
          {section === "activity" && <ActivityPanel data={data} />}
        </div>
      </Card>
      {confirmDialog}
    </div>
  );
};
