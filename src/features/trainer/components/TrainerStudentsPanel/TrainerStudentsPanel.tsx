/**
 * Inscrits & certifications du formateur connecté (GET /api/trainer/students : SES formations uniquement).
 * Actions : mettre à jour la progression (PUT /api/trainer/enrollments/:id) et délivrer le certificat
 * d'un apprenant ayant terminé (POST /api/trainer/enrollments/:id/certificate) — vérifiable publiquement ensuite.
 */
import React, { useMemo, useState } from "react";
import { Users } from "lucide-react";
import { canIssueCertificate } from "@/domains/academy";
import { StudentFileDialog } from "@/features/classroom";
import { openCertificate } from "@/features/documents";
import { DataTable, Notice } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import type { TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";
import { studentColumns, buildStudentActions } from "./studentColumns";
import { ProgressDialog } from "./ProgressDialog";
import { CertificateDialog } from "./CertificateDialog";
import { CertificateRevocationDialog } from "./CertificateRevocationDialog";

interface TrainerStudentsPanelProps {
  enrollments: TrainerEnrollmentDTO[];
  loading: boolean;
  onChanged: (enrollment: TrainerEnrollmentDTO) => void;
}

export const TrainerStudentsPanel: React.FC<TrainerStudentsPanelProps> = ({ enrollments, loading, onChanged }) => {
  const [progressFor, setProgressFor] = useState<TrainerEnrollmentDTO | null>(null);
  const [certFor, setCertFor] = useState<TrainerEnrollmentDTO | null>(null);
  const [revokeFor, setRevokeFor] = useState<TrainerEnrollmentDTO | null>(null);
  const [issued, setIssued] = useState<{ number: string; student: string } | null>(null);
  /** Fiche de l'apprenant (coordonnées, progression, travaux et notes) */
  const [fileFor, setFileFor] = useState<string | null>(null);

  const columns = studentColumns;
  const actions = buildStudentActions({
    onFile: (s) => setFileFor(s.id),
    onCertificate: (s) => setCertFor(s),
    onPreview: (s) =>
      openCertificate({
        id: "APERÇU",
        preview: true,
        studentName: s.studentName,
        courseTitle: s.courseTitle,
        scoreOrMention: "Formation validée",
      }),
    onRevoke: (s) => setRevokeFor(s),
    onProgress: (s) => setProgressFor(s),
  });

  const completedWithoutActiveCert = useMemo(
    () =>
      enrollments.filter((e) => canIssueCertificate(e.progressPercent, e.certificateId, e.certificateRevoked)).length,
    [enrollments],
  );

  return (
    <>
      <TabHeader
        title="Inscrits & certifications"
        count={enrollments.length}
        subtitle="Les apprenants inscrits à vos formations, leur progression et leurs certificats."
      />

      {issued && (
        <Notice tone="success" onClose={() => setIssued(null)} title={`Certificat ${issued.number} délivré`}>
          Délivré à {issued.student}. Il est vérifiable dès maintenant sur l'Academy, rubrique « Vérifier un certificat
          ».
        </Notice>
      )}
      {completedWithoutActiveCert > 0 && !issued && (
        <Notice tone="info">
          {completedWithoutActiveCert} apprenant{completedWithoutActiveCert > 1 ? "s ont" : " a"} terminé une formation
          sans certificat actif : utilisez « Délivrer le certificat » pour l’émettre ou le remplacer.
        </Notice>
      )}

      <DataTable
        label="Apprenants inscrits"
        rows={enrollments}
        columns={columns}
        rowKey={(s) => s.id}
        actions={actions}
        loading={loading}
        searchText={(s) => `${s.studentName} ${s.phone} ${s.courseTitle} ${s.certificateId || ""}`}
        searchPlaceholder="Rechercher un apprenant…"
        filters={[
          { id: "all", label: "Tous" },
          { id: "progress", label: "En cours", match: (s) => s.progressPercent < 100 },
          { id: "done", label: "Terminé", match: (s) => s.progressPercent >= 100 },
          { id: "cert", label: "Certifiés", match: (s) => !!s.certificateId && !s.certificateRevoked },
        ]}
        pageSize={10}
        empty={{
          icon: <Users className="h-5 w-5" />,
          title: "Aucun apprenant inscrit pour le moment",
          text: "Les inscriptions à vos formations apparaîtront ici.",
        }}
      />

      <ProgressDialog enrollment={progressFor} onClose={() => setProgressFor(null)} onSaved={onChanged} />
      <CertificateDialog
        enrollment={certFor}
        onClose={() => setCertFor(null)}
        onIssued={(e) => {
          onChanged(e);
          setIssued({ number: e.certificateId!, student: e.studentName });
        }}
      />
      <CertificateRevocationDialog
        enrollment={revokeFor}
        onClose={() => setRevokeFor(null)}
        onRevoked={(e) => {
          onChanged(e);
          setRevokeFor(null);
        }}
      />
      <StudentFileDialog enrollmentId={fileFor} onClose={() => setFileFor(null)} />
    </>
  );
};
