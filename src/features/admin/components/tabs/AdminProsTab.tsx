import React, { useState } from "react";
import { useCan } from "@/shared/shell";
import { BadgeCheck, BadgeX, MessageCircle, Wrench } from "lucide-react";
import { adminApi } from "@/services/api/endpoints/admin";
import {
  Badge,
  Card,
  CardHeader,
  PriceDisplay,
  Rating,
  UserAvatar,
  DataTable,
  type DataTableColumn,
  useNotice,
} from "@/shared/ui";
import { type AdminDashboardProps } from "../../types";
import { allowIf } from "../../hooks/teamGate";
import { proCertifiedMessage, whatsappLink } from "@/services/notifications";
import { WhatsAppNotifyButton, whatsAppNotifyAction } from "@/shared/components/WhatsAppNotifyButton";

/**
 * Annuaire des prestataires : certification (badge « Certifié ») via PUT /api/admin/providers/:id/verify.
 * La suppression d'une fiche passe par la suppression du compte (onglet Comptes & rôles).
 */
export const AdminProsTab: React.FC<AdminDashboardProps> = ({ adminPros, setAdminPros, proSearch, setProSearch }) => {
  const { notify, noticeEl } = useNotice();
  const [busy, setBusy] = useState<string | null>(null);
  const canVerify = useCan("prestations.prestataires", "valider");

  const setVerified = async (p: any, verified: boolean) => {
    setBusy(String(p.id));
    const res = await adminApi.verifyProvider(String(p.id), verified);
    setBusy(null);
    if (!res.ok || !res.data?.provider) return notify("error", `${p.fullName} : ${res.error}`);
    setAdminPros(adminPros.map((item) => (item.id === p.id ? { ...item, verified } : item)));
    notify(
      "success",
      verified ? `${p.fullName} est désormais certifié.` : `Certification retirée pour ${p.fullName}.`,
      verified ? <WhatsAppNotifyButton phone={p.phone} message={proCertifiedMessage(p.fullName)} /> : undefined,
    );
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: "pro",
      header: "Prestataire",
      primary: true,
      render: (p) => (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={p.fullName} src={p.avatar || null} size={36} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy-900">{p.fullName}</span>
            <span className="block truncate text-[12.5px] text-ink-600">{p.phone || "—"}</span>
          </span>
        </span>
      ),
    },
    { key: "category", header: "Spécialité", render: (p) => p.category || "—" },
    { key: "region", header: "Région", render: (p) => p.region || "—" },
    {
      key: "rate",
      header: "Tarif horaire",
      className: "whitespace-nowrap",
      render: (p) => <PriceDisplay amountFcfa={p.hourlyRateFCFA ?? null} className="font-semibold" />,
    },
    {
      key: "rating",
      header: "Note",
      render: (p) =>
        p.reviewsCount ? (
          <Rating value={p.rating} count={p.reviewsCount} />
        ) : (
          <span className="text-ink-500">Aucun avis</span>
        ),
    },
    {
      key: "verified",
      header: "Certification",
      render: (p) => (p.verified ? <Badge tone="success">Certifié</Badge> : <Badge>Non certifié</Badge>),
    },
  ];

  return (
    <Card padding="lg">
      {noticeEl}
      <CardHeader title={`Prestataires (${adminPros.length})`} />
      <DataTable<any>
        pageSize={10}
        label="Prestataires"
        rows={adminPros}
        rowKey={(p) => String(p.id)}
        columns={columns}
        searchText={(p) => `${p.fullName} ${p.category ?? ""} ${p.region}`}
        searchPlaceholder="Nom, spécialité ou région…"
        search={proSearch}
        onSearchChange={setProSearch}
        filters={[
          { id: "ALL", label: "Tous" },
          { id: "VERIFIED", label: "Certifiés", match: (p) => !!p.verified },
          { id: "UNVERIFIED", label: "Non certifiés", match: (p) => !p.verified },
        ]}
        actions={[
          allowIf(canVerify, {
            label: (p) => (busy === String(p.id) ? "Certification…" : "Certifier"),
            icon: <BadgeCheck className="h-4 w-4" />,
            tone: "primary",
            hidden: (p) => !!p.verified,
            disabled: () => !!busy,
            onClick: (p) => setVerified(p, true),
          }),
          allowIf(canVerify, {
            label: "Retirer la certification",
            icon: <BadgeX className="h-4 w-4" />,
            hidden: (p) => !p.verified,
            disabled: () => !!busy,
            onClick: (p) => setVerified(p, false),
          }),
          whatsAppNotifyAction<any>(
            (p) => p.phone,
            (p) => (p.verified ? proCertifiedMessage(p.fullName) : ""),
          ),
          {
            label: "WhatsApp",
            icon: <MessageCircle className="h-4 w-4" />,
            hidden: (p) => !p.phone,
            href: (p) => whatsappLink(String(p.phone)),
            onClick: () => {},
          },
        ]}
        empty={{
          icon: <Wrench className="h-5 w-5" />,
          title: "Aucun prestataire",
          text: "Les prestataires inscrits sur la marketplace apparaîtront ici.",
        }}
      />
    </Card>
  );
};
