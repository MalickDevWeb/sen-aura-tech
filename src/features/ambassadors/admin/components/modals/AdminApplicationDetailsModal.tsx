import React from "react";
import { useCan } from "@/shared/shell";
import { Button, Dialog } from "@/shared/ui";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../../components/AmbassadorStatusBadge";
import { formatDate } from "@/shared/utils/format";

interface Props {
  app: AmbassadorApplicationDTO | null;
  onClose: () => void;
  onValidate: (app: AmbassadorApplicationDTO) => void;
  onReject: (app: AmbassadorApplicationDTO) => void;
}

/** Dossier complet d'une candidature. */
export const AdminApplicationDetailsModal: React.FC<Props> = ({ app, onClose, onValidate, onReject }) => {
  const canDecide = useCan("ambassadeurs.candidatures", "valider");
  if (!app) return null;
  const socials = Object.entries(app.socialNetworks || {}).filter(([, v]) => v);
  const rows: [string, React.ReactNode][] = [
    ["Statut", <AmbassadorStatusBadge key="s" status={app.status} />],
    ["Matricule", app.ambassadorCode || "—"],
    ["Email", app.email],
    ["Téléphone", app.phone],
    ["Localisation", [app.city, app.country].filter(Boolean).join(", ") || "—"],
    ["Profession", app.profession || "—"],
    ["Palier / taux", app.status === "VALIDE" ? `${app.tier || "—"} · ${app.commissionRatePercent ?? "—"} %` : "—"],
    ["Secteurs", app.contactDomains?.length ? app.contactDomains.join(", ") : "—"],
    ["Compétences", app.skills?.length ? app.skills.join(", ") : "—"],
    ["Réseaux", socials.length ? socials.map(([k, v]) => `${k} : ${v}`).join(" · ") : "—"],
  ];
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={app.fullName}
      description={`Candidature ${app.id}${app.createdAt ? ` · reçue le ${formatDate(app.createdAt)}` : ""}`}
      footer={
        canDecide && app.status === "EN_ATTENTE" ? (
          <>
            <Button variant="ghost" onClick={() => onReject(app)}>
              Refuser
            </Button>
            <Button onClick={() => onValidate(app)}>Valider</Button>
          </>
        ) : (
          <Button onClick={onClose}>Fermer</Button>
        )
      }
    >
      <dl className="divide-y divide-ink-100 rounded-2xl border border-ink-100 text-[14px]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr]">
            <dt className="text-ink-600">{k}</dt>
            <dd className="break-words font-medium text-navy-900">{v}</dd>
          </div>
        ))}
      </dl>
      {[
        ["Expérience", app.experience],
        ["Motivation", app.motivation],
        ["Retour de l'équipe", app.feedbackNotes],
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k} className="mt-4">
            <p className="text-[13px] font-semibold text-navy-900">{k}</p>
            <p className="mt-1 whitespace-pre-line rounded-xl bg-ink-50 px-4 py-3 text-[14px] leading-relaxed text-ink-700">
              {v}
            </p>
          </div>
        ))}
      {(app.linkedinUrl || app.portfolioUrl) && (
        <p className="mt-4 flex flex-wrap gap-4 text-[14px]">
          {app.linkedinUrl && (
            <a
              href={app.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-navy-900 underline hover:text-gold-700"
            >
              Profil LinkedIn
            </a>
          )}
          {app.portfolioUrl && (
            <a
              href={app.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-navy-900 underline hover:text-gold-700"
            >
              Portfolio
            </a>
          )}
        </p>
      )}
    </Dialog>
  );
};
