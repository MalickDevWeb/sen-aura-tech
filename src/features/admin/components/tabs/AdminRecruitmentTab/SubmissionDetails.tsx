/** Fiche d'une candidature (lecture) : objet, offre, contact, profil, LinkedIn, CV, présentation, dates. */
import React from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  ExternalLink,
  FileText,
  Linkedin,
  Mail,
  Phone,
  Sparkles,
  UserRound,
} from "lucide-react";
import { CV_PURPOSE_LABELS } from "@/domains/contenu";
import type { CvSubmissionDTO } from "@/services/api/contract/domains/recrutement";
import { Badge } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { CvStatusBadge } from "./labels";

const link =
  "inline-flex min-w-0 items-start gap-2 font-semibold text-navy-900 underline underline-offset-2 hover:text-gold-700";
const Row: React.FC<{ label: string; icon: React.ReactNode; children: React.ReactNode; className?: string }> = ({
  label,
  icon,
  children,
  className = "",
}) => (
  <div className={`min-w-0 rounded-2xl border border-ink-100 bg-white p-4 sm:p-5 ${className}`}>
    <dt className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">
      <span className="text-gold-600">{icon}</span>
      {label}
    </dt>
    <dd className="mt-2 min-w-0 break-words text-[14px] leading-relaxed text-navy-900 [overflow-wrap:anywhere]">
      {children}
    </dd>
  </div>
);

/**
 * `cvLink` : lien signé rendu par le serveur (10 min) — le stockage refuse le lien public des PDF.
 * Le lien expiré se renouvelle en rouvrant la fiche.
 */
export const SubmissionDetails: React.FC<{ cv: CvSubmissionDTO; cvLink?: string }> = ({ cv, cvLink }) => (
  <div className="space-y-6">
    <section className="rounded-3xl bg-gradient-to-br from-navy-900 to-navy-800 p-5 text-white shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <CvStatusBadge status={cv.status} />
          <Badge tone="info">{CV_PURPOSE_LABELS[cv.purpose]}</Badge>
        </div>
        <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80">{cv.id}</span>
      </div>
      <p className="mt-5 flex items-center gap-2 text-sm text-white/75">
        <CalendarDays className="h-4 w-4 text-gold-400" aria-hidden="true" />
        Reçue le {formatDate(cv.createdAt, { withTime: true })}
      </p>
    </section>

    <dl className="grid gap-3 sm:grid-cols-2">
      {cv.offerId && (
        <Row label="Offre visée" icon={<BriefcaseBusiness className="h-4 w-4" />} className="sm:col-span-2">
          <span className="font-semibold">{cv.offerTitle ?? cv.offerId}</span>
          <span className="ml-2 text-xs text-ink-500">{cv.offerId}</span>
        </Row>
      )}
      <Row label="Contact" icon={<Mail className="h-4 w-4" />} className="sm:col-span-2">
        <span className="grid gap-2 sm:grid-cols-2">
          <a className={`${link} break-all`} href={`mailto:${cv.email}`}>
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" /> {cv.email}
          </a>
          <a className={link} href={`tel:${cv.phone.replace(/\s/g, "")}`}>
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" /> {cv.phone}
          </a>
        </span>
      </Row>
      <Row label="Spécialité" icon={<Sparkles className="h-4 w-4" />}>
        {cv.speciality}
      </Row>
      <Row label="Expérience" icon={<UserRound className="h-4 w-4" />}>
        {cv.experienceLevel}
      </Row>
      <Row label="LinkedIn" icon={<Linkedin className="h-4 w-4" />}>
        {cv.linkedinUrl ? (
          <a className={link} href={cv.linkedinUrl} target="_blank" rel="noopener noreferrer">
            <Linkedin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            <span>Voir le profil</span>
            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-ink-500">Non renseigné</span>
        )}
      </Row>
      <Row label="CV" icon={<FileText className="h-4 w-4" />}>
        {cvLink?.startsWith("https://") ? (
          <a className={`${link} underline underline-offset-2`} href={cvLink} target="_blank" rel="noopener noreferrer">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            <span>{cv.cvFileName || "Ouvrir le CV"}</span>
            <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-ink-500">
            {cv.cvUrl ? "CV joint, mais impossible à ouvrir pour le moment" : "Aucun fichier joint"}
          </span>
        )}
      </Row>
      {cv.decidedAt && (
        <Row label="Dernière décision" icon={<CalendarDays className="h-4 w-4" />}>
          {formatDate(cv.decidedAt, { withTime: true })}
        </Row>
      )}
    </dl>

    <section className="rounded-3xl border border-gold-200/70 bg-gold-50/60 p-5 sm:p-6">
      <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
        <Sparkles className="h-4 w-4 text-gold-600" aria-hidden="true" /> Présentation du candidat
      </h3>
      <p className="mt-3 whitespace-pre-line text-[14px] leading-7 text-ink-700">
        {cv.bioSkills || "Aucune présentation n’a été renseignée."}
      </p>
    </section>
  </div>
);
