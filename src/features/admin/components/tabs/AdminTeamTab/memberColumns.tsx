/** Équipe → Membres : une ligne par délégation (personne, rôle d'équipe, périmètre, dates, statut). */
import React from "react";
import type { DelegationDTO, TeamMemberDTO } from "@/services/api/contract/domains/equipe";
import { Badge, CellText, type DataTableColumn } from "@/shared/ui";
import { ROLE_LABELS } from "../../../types";
import { DELEGATION_STATUS, shortDate } from "./labels";

export interface MemberRow {
  key: string;
  member: TeamMemberDTO;
  delegation: DelegationDTO;
}

export const toMemberRows = (members: TeamMemberDTO[]): MemberRow[] =>
  members.flatMap((member) => member.delegations.map((delegation) => ({ key: delegation.id, member, delegation })));

export const isEnded = (d: DelegationDTO) => d.status === "RETIREE" || d.status === "EXPIREE";

export const memberColumns: DataTableColumn<MemberRow>[] = [
  {
    key: "person",
    header: "Personne",
    primary: true,
    render: ({ member }) => (
      <CellText
        title={member.fullName}
        sub={[member.phone, `Compte : ${ROLE_LABELS[member.role] ?? member.role}`].filter(Boolean).join(" · ")}
      />
    ),
  },
  {
    key: "role",
    header: "Rôle d'équipe",
    render: ({ delegation }) => <span className="font-semibold text-navy-900">{delegation.roleName}</span>,
  },
  { key: "scope", header: "Périmètre", render: ({ delegation }) => delegation.scope.label ?? delegation.scope.type },
  {
    key: "dates",
    header: "Dates",
    className: "whitespace-nowrap",
    render: ({ delegation }) => `${shortDate(delegation.startsAt)} → ${shortDate(delegation.endsAt)}`,
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: ({ delegation }) => {
      const s = DELEGATION_STATUS[delegation.status];
      return (
        <span title={delegation.reason ? `Motif : ${delegation.reason}` : undefined}>
          <Badge tone={s.tone}>{s.label}</Badge>
        </span>
      );
    },
  },
];
