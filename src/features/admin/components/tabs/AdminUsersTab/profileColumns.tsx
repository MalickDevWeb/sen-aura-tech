import React from "react";
import { formatCurrency } from "@/config/constants";
import { Badge, StatusBadge, UserAvatar, type DataTableColumn } from "@/shared/ui";
import { timeAgo } from "@/shared/utils/format";
import type { AdminProfile } from "../../../hooks/useAdminData";
import { ROLE_LABELS } from "../../../types";
import { PROFILE_STATUS, SUBSCRIPTION_STATUS } from "./profileHelpers";

export function profileColumns(currency: "FCFA" | "EUR"): DataTableColumn<AdminProfile>[] {
  return [
    {
      key: "holder",
      header: "Titulaire",
      primary: true,
      render: (profile) => (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={profile.full_name || profile.display_name || ""} size={36} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy-900">
              {profile.full_name || profile.display_name || "Sans nom"}
            </span>
            <span className="block truncate text-[12.5px] text-ink-600">
              {[profile.company_name || profile.academy_name || profile.profession, profile.phone]
                .filter(Boolean)
                .join(" · ") || "—"}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "type",
      header: "Profil",
      render: (profile) => <Badge tone="navy">{ROLE_LABELS[profile.profile_type] ?? profile.profile_type}</Badge>,
    },
    {
      key: "plan",
      header: "Abonnement",
      render: (profile) => {
        const subscription = profile.subscriptions[0];
        if (!subscription) return <span className="text-ink-500">—</span>;
        return (
          <span>
            <span className="block font-semibold">{subscription.plan_name}</span>
            <span className="block text-[12.5px] text-ink-600">
              {formatCurrency(subscription.price_fcfa, currency)} ·{" "}
              {SUBSCRIPTION_STATUS[subscription.status] ?? "statut inconnu"}
            </span>
          </span>
        );
      },
    },
    { key: "date", header: "Demande", render: (profile) => timeAgo(profile.created_at) || "—", hideOnMobile: false },
    {
      key: "status",
      header: "Statut",
      render: (profile) => <StatusBadge status={PROFILE_STATUS[profile.status] ?? profile.status} />,
    },
  ];
}
