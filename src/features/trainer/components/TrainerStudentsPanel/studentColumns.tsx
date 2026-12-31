/** Colonnes et actions du tableau des apprenants inscrits. */
import React from "react";
import { Award, BarChart3, Eye, IdCard, MessageCircle } from "lucide-react";
import { canIssueCertificate } from "@/domains/academy";
import { Badge, type DataTableAction, type DataTableColumn } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { whatsappLink } from "@/services/notifications";
import type { TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";

const PAYMENT: Record<
  TrainerEnrollmentDTO["paymentStatus"],
  { tone: "success" | "warning" | "neutral"; label: string }
> = {
  PAYE: { tone: "success", label: "Payé" },
  EN_ATTENTE: { tone: "warning", label: "Paiement en attente" },
  GRATUIT: { tone: "neutral", label: "Gratuit" },
};

export const studentColumns: DataTableColumn<TrainerEnrollmentDTO>[] = [
  {
    key: "name",
    header: "Apprenant",
    primary: true,
    render: (s) => (
      <div className="min-w-0">
        <p className="truncate font-semibold text-navy-900">{s.studentName}</p>
        {s.phone && <p className="truncate text-[12.5px] text-ink-500">{s.phone}</p>}
      </div>
    ),
  },
  {
    key: "course",
    header: "Formation",
    render: (s) => <span className="line-clamp-2 text-ink-700">{s.courseTitle}</span>,
  },
  {
    key: "progress",
    header: "Progression",
    render: (s) => (
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-20 overflow-hidden rounded-full bg-ink-100">
          <span
            className={`block h-full rounded-full ${s.progressPercent >= 100 ? "bg-success-500" : "bg-gold-500"}`}
            style={{ width: `${s.progressPercent}%` }}
          />
        </span>
        <span className="whitespace-nowrap text-[12.5px] font-semibold">{s.progressPercent} %</span>
      </span>
    ),
  },
  {
    key: "payment",
    header: "Paiement",
    render: (s) => <Badge tone={PAYMENT[s.paymentStatus].tone}>{PAYMENT[s.paymentStatus].label}</Badge>,
  },
  {
    key: "certificate",
    header: "Certificat",
    aside: true,
    render: (s) =>
      s.certificateRevoked ? (
        <Badge tone="warning">Révoqué</Badge>
      ) : s.certificateId ? (
        <Badge tone="success">
          <Award className="h-3.5 w-3.5" aria-hidden="true" /> {s.certificateId}
        </Badge>
      ) : (
        <span className="text-[12.5px] text-ink-500">—</span>
      ),
  },
  {
    key: "date",
    header: "Inscription",
    hideOnMobile: true,
    render: (s) => <span className="text-ink-700">{formatDate(s.createdAt) || "—"}</span>,
  },
];

interface StudentActionHandlers {
  onFile: (s: TrainerEnrollmentDTO) => void;
  onCertificate: (s: TrainerEnrollmentDTO) => void;
  onPreview: (s: TrainerEnrollmentDTO) => void;
  onRevoke: (s: TrainerEnrollmentDTO) => void;
  onProgress: (s: TrainerEnrollmentDTO) => void;
}

export const buildStudentActions = (h: StudentActionHandlers): DataTableAction<TrainerEnrollmentDTO>[] => [
  {
    label: "Fiche de l'apprenant",
    icon: <IdCard className="h-4 w-4" />,
    onClick: (s) => h.onFile(s),
  },
  {
    label: "Délivrer le certificat",
    icon: <Award className="h-4 w-4" />,
    tone: "primary",
    hidden: (s) => !canIssueCertificate(s.progressPercent, s.certificateId, s.certificateRevoked),
    onClick: (s) => h.onCertificate(s),
  },
  {
    label: "Aperçu du certificat",
    icon: <Eye className="h-4 w-4" />,
    hidden: (s) => s.progressPercent < 100,
    onClick: (s) => h.onPreview(s),
  },
  {
    label: "Révoquer le certificat",
    icon: <Award className="h-4 w-4" />,
    tone: "danger",
    hidden: (s) => !s.certificateId || s.certificateRevoked,
    onClick: (s) => h.onRevoke(s),
  },
  {
    label: "Mettre à jour la progression",
    icon: <BarChart3 className="h-4 w-4" />,
    hidden: (s) => !!s.certificateId || s.certificateRevoked,
    onClick: (s) => h.onProgress(s),
  },
  {
    label: "Contacter sur WhatsApp",
    icon: <MessageCircle className="h-4 w-4" />,
    hidden: (s) => !s.phone,
    onClick: () => {},
    href: (s) =>
      whatsappLink(
        s.phone,
        `Bonjour ${s.studentName}, je suis votre formateur pour « ${s.courseTitle} » sur SEN AURA Academy.`,
      ),
  },
];
