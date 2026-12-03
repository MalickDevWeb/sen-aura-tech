import React from "react";
import { ArrowRight, Briefcase, CheckCircle2, Clock3, Plus, QrCode, Target, Wallet } from "lucide-react";
import { ActivityList, Badge, Button, Card, CardHeader, EmptyState, StatCard, PriceDisplay } from "@/shared/ui";
import { AmbassadorProspectDTO } from "@/services/api/contracts";
import type { AmbassadorKpis, AmbassadorTab } from "../../hooks/useAmbassador";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { CopyLinkButton } from "../CopyLinkButton";
import { formatDate } from "@/shared/utils/format";

interface AmbassadorOverviewTabProps {
  ambassadorName: string;
  ambassadorCode: string;
  kpis: AmbassadorKpis;
  prospects: AmbassadorProspectDTO[];
  referralLink: string;
  isLoading: boolean;
  setActiveTab: (tab: AmbassadorTab) => void;
  onAddProspect: () => void;
}

const byDateDesc = (a: AmbassadorProspectDTO, b: AmbassadorProspectDTO) =>
  (b.createdAt || "").localeCompare(a.createdAt || "");

export const AmbassadorOverviewTab: React.FC<AmbassadorOverviewTabProps> = ({
  ambassadorName,
  ambassadorCode,
  kpis,
  prospects,
  referralLink,
  isLoading,
  setActiveTab,
  onAddProspect,
}) => {
  const recent = [...prospects].sort(byDateDesc).slice(0, 5);
  const firstName = ambassadorName.split(" ")[0];
  const loadingValue = isLoading ? "…" : undefined;

  return (
    <div className="space-y-6">
      <Card padding="lg" className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[20px] font-extrabold text-navy-900">Bonjour {firstName}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-ink-600">
            Ambassadeur officiel <Badge tone="gold">Matricule {ambassadorCode}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onAddProspect} icon={<Plus className="h-4 w-4" />}>
            Déclarer un prospect
          </Button>
          <Button variant="outline" onClick={() => setActiveTab("profile")} icon={<QrCode className="h-4 w-4" />}>
            Mon QR code
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          tone="gold"
          icon={<Wallet className="h-5 w-5" />}
          value={loadingValue ?? <PriceDisplay variant="amount" amountFcfa={kpis.totalEarnedFCFA} />}
          label="Commissions gagnées"
          onClick={() => setActiveTab("commissions")}
        />
        <StatCard
          tone="navy"
          icon={<Target className="h-5 w-5" />}
          value={loadingValue ?? kpis.prospectsCount}
          label="Prospects déclarés"
          onClick={() => setActiveTab("prospects")}
        />
        <StatCard
          tone="info"
          icon={<Clock3 className="h-5 w-5" />}
          value={loadingValue ?? kpis.openCount}
          label="Prospects en cours"
          onClick={() => setActiveTab("prospects")}
        />
        <StatCard
          tone="success"
          icon={<CheckCircle2 className="h-5 w-5" />}
          value={loadingValue ?? kpis.signedCount}
          label="Projets signés"
          onClick={() => setActiveTab("projects")}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="min-w-0 lg:col-span-3">
          <CardHeader
            title="Prospects récents"
            action={
              prospects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("prospects")}
                  className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-navy-900 hover:text-gold-700"
                >
                  Voir tout <ArrowRight className="h-4 w-4" />
                </button>
              )
            }
          />
          <ActivityList
            items={recent.map((p) => ({
              id: p.id,
              icon: <Briefcase className="h-5 w-5" />,
              title: p.companyName,
              subtitle: [p.clientNeed, formatDate(p.createdAt)].filter(Boolean).join(" · "),
              meta: <AmbassadorStatusBadge status={p.status} />,
            }))}
            empty={
              <EmptyState
                icon={<Target className="h-5 w-5" />}
                title={isLoading ? "Chargement de vos prospects…" : "Aucun prospect déclaré"}
                text={isLoading ? undefined : "Déclarez votre premier prospect pour qu'il soit protégé à votre nom."}
                action={
                  !isLoading && (
                    <Button size="sm" variant="secondary" onClick={onAddProspect} icon={<Plus className="h-4 w-4" />}>
                      Déclarer un prospect
                    </Button>
                  )
                }
              />
            }
          />
        </Card>

        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Mon lien personnel" />
            <p className="text-[13.5px] text-ink-600">
              Votre lien et votre QR code ouvrent votre carte vérifiée : les demandes de devis des visiteurs vous sont
              attribuées.
            </p>
            <p className="mt-3 break-all rounded-xl bg-ink-50 px-3.5 py-2.5 text-[13px] font-medium text-navy-900">
              {referralLink}
            </p>
            <CopyLinkButton value={referralLink} className="mt-3 w-full" />
          </Card>

          <Card>
            <CardHeader
              title="Mes commissions"
              action={
                <button
                  type="button"
                  onClick={() => setActiveTab("commissions")}
                  className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-navy-900 hover:text-gold-700"
                >
                  Détail <ArrowRight className="h-4 w-4" />
                </button>
              }
            />
            <dl className="divide-y divide-ink-100 text-[14px]">
              {[
                { label: "Disponible au retrait", value: kpis.availableFCFA },
                { label: "Déjà versé", value: kpis.paidFCFA },
                { label: "Retraits en cours", value: kpis.requestedFCFA },
                { label: "En attente client", value: kpis.pendingFCFA },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between py-2.5">
                  <dt className="text-ink-600">{r.label}</dt>
                  <dd>
                    <PriceDisplay variant="amount" amountFcfa={r.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
};
