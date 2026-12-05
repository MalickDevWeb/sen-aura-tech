/** Fiche d'une candidature (lecture) : objet, offre, contact, profil, LinkedIn, CV, présentation, dates. */
import React from "react";
import { ExternalLink, FileText, Linkedin, Mail, Phone } from "lucide-react";
import { CV_PURPOSE_LABELS } from "@/domains/contenu";
import type { CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { Badge } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { CvStatusBadge } from "./labels";

const link =
  "inline-flex items-center gap-1.5 font-semibold text-navy-900 underline underline-offset-2 hover:text-gold-700";
const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <dt className="text-[12px] font-semibold uppercase tracking-wider text-ink-500">{label}</dt>
    <dd className="mt-0.5 text-[14px] text-navy-900">{children}</dd>
  </div>
);

/**
 * `cvLink` : lien signé rendu par le serveur (10 min) — le stockage refuse le lien public des PDF.
 * Le lien expiré se renouvelle en rouvrant la fiche.
 */
export const SubmissionDetails: React.FC<{ cv: CvSubmissionDTO; cvLink?: string }> = ({ cv, cvLink }) => (
  <div className="space-y-5">
    <div className="flex flex-wrap gap-2">
      <CvStatusBadge status={cv.status} />
      <Badge tone="navy">{CV_PURPOSE_LABELS[cv.purpose]}</Badge>
      <Badge tone="neutral">{cv.id}</Badge>
    </div>
    <dl className="grid gap-4 sm:grid-cols-2">
      {cv.offerId && (
        <Row label="Offre visée">
          {cv.offerTitle ?? cv.offerId} <span className="text-ink-500">({cv.offerId})</span>
        </Row>
      )}
      <Row label="Contact">
        <span className="flex flex-col gap-1">
          <a className={link} href={`mailto:${cv.email}`}>
            <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {cv.email}
          </a>
          <a className={link} href={`tel:${cv.phone.replace(/\s/g, "")}`}>
            <Phone className="h-3.5 w-3.5" aria-hidden="true" /> {cv.phone}
          </a>
        </span>
      </Row>
      <Row label="Spécialité">{cv.speciality}</Row>
      <Row label="Expérience">{cv.experienceLevel}</Row>
      <Row label="LinkedIn">
        {cv.linkedinUrl ? (
          <a className={link} href={cv.linkedinUrl} target="_blank" rel="noopener noreferrer">
            <Linkedin className="h-3.5 w-3.5" aria-hidden="true" /> Voir le profil{" "}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-ink-500">Non renseigné</span>
        )}
      </Row>
      <Row label="CV">
        {cvLink?.startsWith("https://") ? (
          <a className={link} href={cvLink} target="_blank" rel="noopener noreferrer">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" /> {cv.cvFileName || "Ouvrir le CV"}
          </a>
        ) : (
          <span className="text-ink-500">
            {cv.cvUrl ? "CV joint, mais impossible à ouvrir pour le moment" : "Aucun fichier joint"}
          </span>
        )}
      </Row>
      <Row label="Reçue le">{formatDate(cv.createdAt, { withTime: true })}</Row>
      {cv.decidedAt && <Row label="Dernière décision">{formatDate(cv.decidedAt, { withTime: true })}</Row>}
    </dl>
    <div>
      <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-500">Présentation</p>
      <p className="mt-1 whitespace-pre-line rounded-2xl bg-ink-50 p-4 text-[14px] leading-relaxed text-ink-700">
        {cv.bioSkills || "Aucune présentation."}
      </p>
    </div>
  </div>
);
