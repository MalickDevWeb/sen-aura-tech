/** Recrutement (admin) : pastilles de statut, options des filtres et colonnes des tableaux. */
import React from "react";
import {
  CV_PURPOSES,
  CV_PURPOSE_LABELS,
  CV_STATUSES,
  CV_STATUS_LABELS,
  OFFER_STATUS_LABELS,
  OFFER_TYPE_LABELS,
  WORK_MODE_LABELS,
  type CvStatus,
  type OfferStatus,
} from "@/domains/contenu";
import type { CvSubmissionDTO, RecruitmentOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Badge, type BadgeTone, type DataTableColumn } from "@/shared/ui";
import { formatDate, timeAgo } from "@/shared/utils/format";

const CV_TONE: Record<CvStatus, BadgeTone> = {
  NOUVELLE: "gold",
  EN_ETUDE: "info",
  ENTRETIEN: "navy",
  RETENUE: "success",
  REFUSEE: "danger",
};
const OFFER_TONE: Record<OfferStatus, BadgeTone> = {
  BROUILLON: "neutral",
  PUBLIEE: "success",
  POURVUE: "info",
  FERMEE: "warning",
};

export const CvStatusBadge: React.FC<{ status: CvStatus }> = ({ status }) => (
  <Badge tone={CV_TONE[status]}>{CV_STATUS_LABELS[status]}</Badge>
);
export const OfferStatusBadge: React.FC<{ status: OfferStatus }> = ({ status }) => (
  <Badge tone={OFFER_TONE[status]}>{OFFER_STATUS_LABELS[status]}</Badge>
);

export const PURPOSE_OPTIONS = CV_PURPOSES.map((v) => ({ value: v, label: CV_PURPOSE_LABELS[v] }));
export const STATUS_OPTIONS = CV_STATUSES.map((v) => ({ value: v, label: CV_STATUS_LABELS[v] }));

export const submissionColumns: DataTableColumn<CvSubmissionDTO>[] = [
  {
    key: "candidate",
    header: "Candidat",
    primary: true,
    render: (c) => {
      const initials = c.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
      return (
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-[12px] font-extrabold text-gold-400 ring-4 ring-ink-50">
            {initials}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-bold text-navy-900">{c.fullName}</span>
            <span className="block truncate text-[12.5px] text-ink-600">{c.email}</span>
          </span>
        </span>
      );
    },
  },
  {
    key: "purpose",
    header: "Objet",
    render: (c) => (
      <span className="block min-w-0 max-w-[16rem]">
        <span className="block">{CV_PURPOSE_LABELS[c.purpose]}</span>
        {c.offerTitle && <span className="block truncate text-[12.5px] text-ink-600">{c.offerTitle}</span>}
      </span>
    ),
  },
  { key: "speciality", header: "Profil", render: (c) => `${c.speciality} · ${c.experienceLevel}` },
  { key: "date", header: "Reçue", className: "whitespace-nowrap", render: (c) => timeAgo(c.createdAt) || "—" },
  { key: "status", header: "Statut", aside: true, render: (c) => <CvStatusBadge status={c.status} /> },
];

export const offerColumns: DataTableColumn<RecruitmentOfferDTO>[] = [
  {
    key: "title",
    header: "Offre",
    primary: true,
    render: (o) => (
      <span className="block min-w-0 max-w-[15rem]">
        <span className="block truncate font-semibold text-navy-900" title={o.title}>
          {o.title}
        </span>
        <span className="block text-[12.5px] text-ink-600">{o.id}</span>
      </span>
    ),
  },
  { key: "type", header: "Type", render: (o) => OFFER_TYPE_LABELS[o.type] },
  {
    key: "place",
    header: "Lieu",
    render: (o) => (
      <span className="block whitespace-nowrap">
        {o.location}
        <span className="block text-[12.5px] text-ink-600">{WORK_MODE_LABELS[o.workMode]}</span>
      </span>
    ),
  },
  {
    key: "deadline",
    header: "Date limite",
    className: "whitespace-nowrap",
    render: (o) => (o.deadline ? formatDate(o.deadline) : "Sans limite"),
  },
  {
    key: "count",
    header: "Reçues",
    align: "right",
    className: "whitespace-nowrap",
    render: (o) => o.applicationsCount,
  },
  { key: "status", header: "Statut", aside: true, render: (o) => <OfferStatusBadge status={o.status} /> },
];
