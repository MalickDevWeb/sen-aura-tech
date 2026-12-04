/** Partenaires (admin) : colonnes du tableau (fiche, partenariat, statut, badge & QR). */
import React from "react";
import type { PartnerDTO } from "@/services/api/contract/domains/quotes";
import { StatusBadge, UserAvatar, type DataTableColumn } from "@/shared/ui";
import { timeAgo } from "@/shared/utils/format";
import { PartnerBadgeCard } from "@/features/partners";
import { PARTNER_DELETED_LABEL, isAnonymizedPartner } from "@/domains/partenaires";

export const partnerColumns: DataTableColumn<PartnerDTO>[] = [
  {
    key: "partner",
    header: "Partenaire",
    primary: true,
    render: (p) =>
      isAnonymizedPartner(p) ? (
        <span className="block min-w-0">
          <span className="block font-semibold text-ink-600">{PARTNER_DELETED_LABEL}</span>
          <span className="block text-[12.5px] text-ink-500">Fiche {p.id} gardée pour ses projets et commissions</span>
        </span>
      ) : (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={p.companyName} size={36} />
          <span className="min-w-0 max-w-[12.5rem] 2xl:max-w-none">
            <span className="block truncate font-semibold text-navy-900">{p.companyName}</span>
            <span className="block truncate text-[12.5px] text-ink-600">{p.contactName}</span>
            {p.phone && <span className="block truncate text-[12px] text-ink-500">{p.phone}</span>}
          </span>
        </span>
      ),
  },
  {
    key: "type",
    header: "Partenariat",
    render: (p) => (
      <span className="block min-w-0 max-w-[13rem]">
        <span className="block truncate font-semibold">
          {[p.partnershipType, p.sector].filter(Boolean).join(" · ") || "—"}
        </span>
        {p.city && <span className="block text-[12.5px] text-ink-600">{p.city}</span>}
      </span>
    ),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (p) => (
      <span className="flex flex-col items-start gap-1">
        <StatusBadge status={p.status} label={p.status === "SUSPENDU" ? "Suspendu" : undefined} />
        {p.createdAt && (
          <span className="whitespace-nowrap text-[12px] text-ink-600">Demande {timeAgo(p.createdAt)}</span>
        )}
      </span>
    ),
  },
  {
    key: "badge",
    header: "Badge & QR",
    render: (p) =>
      isAnonymizedPartner(p) ? (
        <span className="text-[12.5px] text-ink-500">Badge non valable</span>
      ) : p.status === "VALIDE" || p.status === "SUSPENDU" ? (
        <PartnerBadgeCard partner={p} compact />
      ) : (
        <span className="text-[12.5px] text-ink-500">Après validation</span>
      ),
  },
];
