import { PROSPECT_STATUS_LABELS, type ProspectStatus } from "@/domains/intelligence";
import type { IntelligenceProspectDTO } from "@/services/api/contract/domains/intelligence";
import { Badge, type BadgeTone, type DataTableColumn } from "@/shared/ui";

const STATUS_TONES: Record<ProspectStatus, BadgeTone> = {
  NOUVEAU: "gold",
  QUALIFIE: "info",
  CONTACTE: "navy",
  RENDEZ_VOUS: "navy",
  DEVIS: "warning",
  GAGNE: "success",
  PERDU: "danger",
};

export const prospectColumns: DataTableColumn<IntelligenceProspectDTO>[] = [
  {
    key: "prospect",
    header: "Prospect",
    primary: true,
    render: (prospect) => (
      <div>
        <p className="font-semibold text-navy-900">{prospect.name}</p>
        {prospect.websiteUrl && (
          <a
            href={prospect.websiteUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] text-navy-700 underline"
          >
            {prospect.websiteUrl}
          </a>
        )}
      </div>
    ),
  },
  {
    key: "sector",
    header: "Secteur",
    render: (prospect) => prospect.sector || <span className="text-ink-400">Non renseigné</span>,
  },
  {
    key: "city",
    header: "Ville",
    render: (prospect) => prospect.city || <span className="text-ink-400">Non renseignée</span>,
  },
  {
    key: "contact",
    header: "Contact",
    render: (prospect) =>
      prospect.phone ? (
        <a href={`tel:${prospect.phone}`} className="text-navy-800 underline">
          {prospect.phone}
        </a>
      ) : (
        <span className="text-ink-400">Non renseigné</span>
      ),
  },
  {
    key: "nextAction",
    header: "Prochaine action",
    render: (prospect) => (
      <div>
        <p>{prospect.nextAction || <span className="text-ink-400">À définir</span>}</p>
        {prospect.nextActionAt && (
          <p className="mt-1 text-[12px] text-ink-600">
            {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(prospect.nextActionAt))}
          </p>
        )}
      </div>
    ),
  },
  {
    key: "status",
    header: "Statut",
    aside: true,
    render: (prospect) => <Badge tone={STATUS_TONES[prospect.status]}>{PROSPECT_STATUS_LABELS[prospect.status]}</Badge>,
  },
];
