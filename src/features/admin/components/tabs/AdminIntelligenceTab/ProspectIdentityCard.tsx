import React from "react";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import { PROSPECT_STATUS_LABELS, type ProspectStatus } from "@/domains/intelligence";
import type { IntelligenceProspectDTO } from "@/services/api/contract/domains/intelligence";
import { Badge, Button, Card, CardHeader } from "@/shared/ui";

interface Props {
  prospect: IntelligenceProspectDTO;
  loading: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

const STATUS_TONES: Record<ProspectStatus, "gold" | "info" | "navy" | "warning" | "success" | "danger"> = {
  NOUVEAU: "gold",
  QUALIFIE: "info",
  CONTACTE: "navy",
  RENDEZ_VOUS: "navy",
  DEVIS: "warning",
  GAGNE: "success",
  PERDU: "danger",
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

export const ProspectIdentityCard: React.FC<Props> = ({ prospect, loading, onRefresh, onClose }) => (
  <Card padding="lg">
    <CardHeader
      title={prospect.name}
      action={
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="ghost"
            icon={<RefreshCw className="h-4 w-4" />}
            loading={loading}
            onClick={onRefresh}
          >
            Actualiser
          </Button>
          <Button size="sm" variant="outline" icon={<ArrowLeft className="h-4 w-4" />} onClick={onClose}>
            Retour
          </Button>
        </div>
      }
    />
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={STATUS_TONES[prospect.status]}>{PROSPECT_STATUS_LABELS[prospect.status]}</Badge>
      {prospect.sector && <Badge tone="neutral">{prospect.sector}</Badge>}
      {prospect.city && <Badge tone="neutral">{prospect.city}</Badge>}
    </div>
    <div className="mt-4 grid gap-2 text-sm text-ink-700 md:grid-cols-2">
      {prospect.address && <p>Adresse : {prospect.address}</p>}
      {prospect.phone && <p>Téléphone : {prospect.phone}</p>}
      {prospect.nextAction && <p>Prochaine action : {prospect.nextAction}</p>}
      {prospect.nextActionAt && <p>Échéance : {formatDate(prospect.nextActionAt)}</p>}
      {prospect.websiteUrl && (
        <a
          href={prospect.websiteUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-navy-800 underline"
        >
          Site web <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </div>
  </Card>
);
