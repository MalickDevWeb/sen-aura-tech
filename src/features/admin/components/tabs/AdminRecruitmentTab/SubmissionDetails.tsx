/** Résumé visuel de la candidature : profil à gauche, informations reçues à droite. */
import React from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Download,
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

const detailLink =
  "inline-flex min-w-0 items-center gap-2 break-all text-sm font-semibold text-navy-900 hover:text-gold-700";

/**
 * `cvLink` : lien signé rendu par le serveur (10 min) — le stockage refuse le lien public des PDF.
 * Le lien expiré se renouvelle en rouvrant la fiche.
 */
export const SubmissionDetails: React.FC<{ cv: CvSubmissionDTO; cvLink?: string }> = ({ cv, cvLink }) => (
  <div className="grid items-start gap-5 xl:grid-cols-[minmax(250px,320px)_minmax(0,1fr)]">
    <aside className="rounded-3xl border border-ink-100 bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-gold-400 bg-gradient-to-br from-ink-50 to-white text-navy-900 shadow-sm">
          <UserRound className="h-12 w-12" aria-hidden="true" />
        </span>
        <h2 className="mt-4 break-words text-xl font-extrabold text-navy-900">{cv.fullName}</h2>
        <Badge tone="info">Candidat</Badge>
      </div>

      <div className="my-5 border-t border-ink-100" />

      <div className="space-y-4">
        <div className="flex min-w-0 items-start gap-3">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />
          <a className={detailLink} href={`mailto:${cv.email}`}>
            {cv.email}
          </a>
        </div>
        <div className="flex items-start gap-3">
          <Phone className="mt-0.5 h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />
          <a className={detailLink} href={`tel:${cv.phone.replace(/\s/g, "")}`}>
            {cv.phone}
          </a>
        </div>

        <div className="border-t border-ink-100 pt-4">
          <p className="text-xs font-medium text-ink-500">Spécialité</p>
          <p className="mt-1 flex items-start gap-2 text-sm font-semibold text-navy-900">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            {cv.speciality}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-ink-500">Expérience</p>
          <p className="mt-1 flex items-start gap-2 text-sm font-semibold text-navy-900">
            <BriefcaseBusiness className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
            {cv.experienceLevel}
          </p>
        </div>

        <div className="border-t border-ink-100 pt-4">
          <p className="mb-2 text-xs font-medium text-ink-500">Profil et CV</p>
          {cv.linkedinUrl ? (
            <a className={`${detailLink} mb-3`} href={cv.linkedinUrl} target="_blank" rel="noopener noreferrer">
              <Linkedin className="h-4 w-4 shrink-0 text-navy-900" aria-hidden="true" />
              Voir le profil LinkedIn
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <p className="mb-3 text-sm text-ink-500">LinkedIn non renseigné</p>
          )}
          {cvLink?.startsWith("https://") ? (
            <a
              className="flex w-full items-center justify-center gap-2 rounded-full border border-navy-900 px-4 py-2.5 text-sm font-bold text-navy-900 transition hover:bg-navy-50"
              href={cvLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Ouvrir le CV
            </a>
          ) : (
            <p className="text-sm text-ink-500">
              {cv.cvUrl ? "CV joint, mais impossible à ouvrir pour le moment" : "Aucun CV joint"}
            </p>
          )}
          {cv.cvFileName && <p className="mt-2 break-all text-center text-xs text-ink-500">{cv.cvFileName}</p>}
        </div>
      </div>
    </aside>

    <div className="min-w-0 space-y-4">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-5 text-white shadow-card sm:p-7">
        <span
          aria-hidden="true"
          className="absolute -right-12 -top-16 -z-10 h-48 w-48 rounded-full border-[20px] border-white/[0.05]"
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CvStatusBadge status={cv.status} />
              <Badge tone="info">{CV_PURPOSE_LABELS[cv.purpose]}</Badge>
            </div>
            <h1 className="mt-3 text-xl font-extrabold sm:text-2xl">{CV_PURPOSE_LABELS[cv.purpose]}</h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-white/80">
              <CalendarDays className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
              Reçue le {formatDate(cv.createdAt, { withTime: true }) || "date non renseignée"}
            </p>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80">{cv.id}</span>
        </div>
        <div className="mt-5 h-1 w-20 rounded-full bg-gold-400" />
      </section>

      {cv.offerId && (
        <section className="flex min-w-0 items-center gap-4 rounded-3xl border border-ink-100 bg-white p-4 shadow-sm shadow-navy-950/[0.03] sm:p-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold-50 text-navy-900">
            <BriefcaseBusiness className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-ink-500">Offre visée</p>
            <p className="mt-1 break-words text-base font-bold text-navy-900">{cv.offerTitle ?? cv.offerId}</p>
            <p className="mt-0.5 text-xs text-ink-500">{cv.offerId}</p>
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-gold-200/70 bg-gradient-to-br from-gold-50/80 to-white p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
          <Sparkles className="h-4 w-4 text-gold-600" aria-hidden="true" />
          Présentation du candidat
        </h3>
        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink-700">
          {cv.bioSkills || "Aucune présentation n’a été renseignée."}
        </p>
      </section>

      {cv.decidedAt && (
        <p className="px-1 text-xs text-ink-500">
          Dernière décision enregistrée le {formatDate(cv.decidedAt, { withTime: true })}
        </p>
      )}
    </div>
  </div>
);
