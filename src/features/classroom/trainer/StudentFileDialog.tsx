/** Formateur : fiche d'un apprenant (coordonnées, progression, travaux et notes). */
import React, { useEffect, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { Badge, Dialog, Notice } from "@/shared/ui";
import { ASSIGNMENT_KIND_LABELS } from "@/domains/academy";
import type { StudentFileDTO } from "@/services/api/contract/domains/classroom";
import { classroomApi } from "@/services/api/endpoints/classroom";
import { fmtDate, fmtDateTime } from "../utils";

const PAYMENT: Record<string, string> = {
  PAYE: "Payé",
  GRATUIT: "Gratuit",
  EN_ATTENTE: "Paiement en attente",
  ANNULE: "Annulé",
};

export const StudentFileDialog: React.FC<{ enrollmentId: string | null; onClose: () => void }> = ({
  enrollmentId,
  onClose,
}) => {
  const [file, setFile] = useState<StudentFileDTO | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setFile(null);
    setError("");
    if (!enrollmentId) return;
    void classroomApi.studentFile(enrollmentId).then((res) => {
      if (res.ok && res.data) setFile(res.data.file);
      else setError(res.error || "Fiche indisponible.");
    });
  }, [enrollmentId]);

  return (
    <Dialog
      open={!!enrollmentId}
      onClose={onClose}
      size="lg"
      title={file ? `Fiche de ${file.name}` : "Fiche de l'apprenant"}
      description={file?.courseTitle}
    >
      {error && <Notice tone="error">{error}</Notice>}
      {!file && !error && <p className="text-[14px] text-ink-500">Chargement…</p>}
      {file && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-ink-50 p-4 text-[14px] text-navy-900">
              <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-ink-500">Coordonnées</p>
              {file.phone ? (
                <a
                  href={`tel:${file.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-2 font-semibold hover:underline"
                >
                  <Phone className="h-4 w-4 text-gold-700" aria-hidden="true" /> {file.phone}
                </a>
              ) : (
                <p className="text-ink-500">Apprenant sans compte en ligne</p>
              )}
              {file.email && (
                <a href={`mailto:${file.email}`} className="mt-1 flex items-center gap-2 hover:underline">
                  <Mail className="h-4 w-4 text-gold-700" aria-hidden="true" /> {file.email}
                </a>
              )}
              {file.region && (
                <p className="mt-1 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gold-700" aria-hidden="true" /> {file.region}
                </p>
              )}
            </div>
            <div className="rounded-2xl bg-ink-50 p-4 text-[14px] text-navy-900">
              <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-ink-500">Suivi</p>
              <p>
                Inscrit le {fmtDate(file.enrolledAt)} · {PAYMENT[file.paymentStatus] || file.paymentStatus}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-200">
                  <div
                    className={`h-full rounded-full ${file.progressPercent >= 100 ? "bg-success-500" : "bg-gold-500"}`}
                    style={{ width: `${file.progressPercent}%` }}
                  />
                </div>
                <span className="font-bold">{file.progressPercent} %</span>
              </div>
              <p className="mt-1 text-[13px] text-ink-600">
                {file.completedLessons} leçon(s) terminée(s) sur {file.totalLessons}
                {file.averageScore !== undefined ? ` · moyenne ${file.averageScore.toLocaleString("fr-FR")} / 20` : ""}
              </p>
              {file.certificateId && (
                <Badge tone="success" className="mt-2">
                  Certificat {file.certificateId}
                </Badge>
              )}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[14px] font-bold text-navy-900">Travaux rendus</p>
            {file.submissions.length === 0 ? (
              <p className="text-[14px] text-ink-500">Aucun travail rendu pour le moment.</p>
            ) : (
              <ul className="divide-y divide-ink-100 rounded-2xl border border-ink-100">
                {file.submissions.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-[14px]">
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold text-navy-900">{s.assignmentTitle}</span>
                      <span className="block text-[12.5px] text-ink-600">
                        {ASSIGNMENT_KIND_LABELS[s.kind]} · rendu {fmtDateTime(s.submittedAt)}
                        {s.late ? " · en retard" : ""}
                      </span>
                    </span>
                    {s.status === "CORRIGE" ? (
                      <Badge tone="success">
                        {s.score} / {s.maxScore}
                      </Badge>
                    ) : (
                      <Badge tone="gold">À corriger</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
};
