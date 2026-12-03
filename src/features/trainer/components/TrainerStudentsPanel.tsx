/**
 * Inscrits & certifications du formateur connecté (GET /api/trainer/students : SES formations uniquement).
 * Actions : mettre à jour la progression (PUT /api/trainer/enrollments/:id) et délivrer le certificat
 * d'un apprenant ayant terminé (POST /api/trainer/enrollments/:id/certificate) — vérifiable publiquement ensuite.
 */
import React, { useMemo, useState } from "react";
import { Award, BarChart3, IdCard, MessageCircle, Users } from "lucide-react";
import { StudentFileDialog } from "@/features/classroom";
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  Input,
  Notice,
  type DataTableAction,
  type DataTableColumn,
} from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";
import { formatDate } from "@/shared/utils/format";
import { useValidatedForm } from "@/shared/validation";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";
import { certificateIssueSchema, progressSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi, type TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";

interface TrainerStudentsPanelProps {
  enrollments: TrainerEnrollmentDTO[];
  loading: boolean;
  onChanged: (enrollment: TrainerEnrollmentDTO) => void;
}

const PAYMENT: Record<
  TrainerEnrollmentDTO["paymentStatus"],
  { tone: "success" | "warning" | "neutral"; label: string }
> = {
  PAYE: { tone: "success", label: "Payé" },
  EN_ATTENTE: { tone: "warning", label: "Paiement en attente" },
  GRATUIT: { tone: "neutral", label: "Gratuit" },
};

export const TrainerStudentsPanel: React.FC<TrainerStudentsPanelProps> = ({ enrollments, loading, onChanged }) => {
  const [progressFor, setProgressFor] = useState<TrainerEnrollmentDTO | null>(null);
  const [certFor, setCertFor] = useState<TrainerEnrollmentDTO | null>(null);
  const [issued, setIssued] = useState<{ number: string; student: string } | null>(null);
  /** Fiche de l'apprenant (coordonnées, progression, travaux et notes) */
  const [fileFor, setFileFor] = useState<string | null>(null);

  const columns: DataTableColumn<TrainerEnrollmentDTO>[] = [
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
        s.certificateId ? (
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

  const actions: DataTableAction<TrainerEnrollmentDTO>[] = [
    {
      label: "Fiche de l'apprenant",
      icon: <IdCard className="h-4 w-4" />,
      onClick: (s) => setFileFor(s.id),
    },
    {
      label: "Délivrer le certificat",
      icon: <Award className="h-4 w-4" />,
      tone: "primary",
      hidden: (s) => !!s.certificateId || s.progressPercent < 100,
      onClick: (s) => setCertFor(s),
    },
    {
      label: "Mettre à jour la progression",
      icon: <BarChart3 className="h-4 w-4" />,
      hidden: (s) => !!s.certificateId,
      onClick: (s) => setProgressFor(s),
    },
    {
      label: "Contacter sur WhatsApp",
      icon: <MessageCircle className="h-4 w-4" />,
      hidden: (s) => !s.phone,
      onClick: () => {},
      href: (s) =>
        getWhatsAppLink(
          s.phone,
          `Bonjour ${s.studentName}, je suis votre formateur pour « ${s.courseTitle} » sur SEN AURA Academy.`,
        ),
    },
  ];

  const completedWithoutCert = useMemo(
    () => enrollments.filter((e) => e.progressPercent >= 100 && !e.certificateId).length,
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
      {completedWithoutCert > 0 && !issued && (
        <Notice tone="info">
          {completedWithoutCert} apprenant{completedWithoutCert > 1 ? "s ont" : " a"} terminé une formation sans
          certificat : utilisez « Délivrer le certificat ».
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
          { id: "cert", label: "Certifiés", match: (s) => !!s.certificateId },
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
      <StudentFileDialog enrollmentId={fileFor} onClose={() => setFileFor(null)} />
    </>
  );
};

/* ---------------- Progression ---------------- */

const ProgressDialog: React.FC<{
  enrollment: TrainerEnrollmentDTO | null;
  onClose: () => void;
  onSaved: (e: TrainerEnrollmentDTO) => void;
}> = ({ enrollment, onClose, onSaved }) => {
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(progressSchema);
  const formId = "trainer-progress-form";

  React.useEffect(() => {
    setValue(enrollment ? String(enrollment.progressPercent) : "");
    setError(null);
    setServerErrors(null);
  }, [enrollment, setServerErrors]);

  if (!enrollment) return null;

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    void submit(
      { progressPercent: value === "" ? undefined : value },
      async ({ progressPercent }) => {
        setSaving(true);
        const r = await trainerApi.updateProgress(enrollment.id, progressPercent);
        setSaving(false);
        if (!r.ok || !r.data?.enrollment) {
          if (r.data?.fieldErrors) setServerErrors(r.data.fieldErrors);
          setError(r.error || "Progression non enregistrée.");
          return;
        }
        onSaved(r.data.enrollment);
        onClose();
      },
      ev.currentTarget,
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Progression de l'apprenant"
      description={`${enrollment.studentName} · ${enrollment.courseTitle}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="space-y-3">
        {error && <Notice tone="error">{error}</Notice>}
        <Input
          label="Progression (%)"
          name="progressPercent"
          type="number"
          inputMode="numeric"
          min={0}
          max={100}
          required
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            clearError("progressPercent");
          }}
          error={errors.progressPercent}
          hint="100 % = formation terminée : le certificat peut alors être délivré."
        />
      </form>
    </Dialog>
  );
};

/* ---------------- Délivrance du certificat ---------------- */

const CertificateDialog: React.FC<{
  enrollment: TrainerEnrollmentDTO | null;
  onClose: () => void;
  onIssued: (e: TrainerEnrollmentDTO) => void;
}> = ({ enrollment, onClose, onIssued }) => {
  const [mention, setMention] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(certificateIssueSchema);
  const formId = "trainer-certificate-form";

  React.useEffect(() => {
    setMention("");
    setError(null);
    setServerErrors(null);
  }, [enrollment, setServerErrors]);

  if (!enrollment) return null;

  const onSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    void submit(
      { mention },
      async (data) => {
        setSaving(true);
        const r = await trainerApi.issueCertificate(enrollment.id, data.mention || undefined);
        setSaving(false);
        if (!r.ok || !r.data?.enrollment) {
          if (r.data?.fieldErrors) setServerErrors(r.data.fieldErrors);
          setError(r.error || "Certificat non délivré.");
          return;
        }
        onIssued(r.data.enrollment);
        onClose();
      },
      ev.currentTarget,
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Délivrer le certificat"
      description={`${enrollment.studentName} · ${enrollment.courseTitle}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button type="submit" form={formId} variant="secondary" loading={saving} icon={<Award className="h-4 w-4" />}>
            Délivrer
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="space-y-3">
        {error && <Notice tone="error">{error}</Notice>}
        <p className="text-[13.5px] text-ink-700">
          Un numéro unique sera attribué. Le certificat sera aussitôt vérifiable publiquement sur SEN AURA Academy ;
          cette action est définitive.
        </p>
        <Input
          label="Mention (facultatif)"
          name="mention"
          maxLength={80}
          value={mention}
          onChange={(e) => {
            setMention(e.target.value);
            clearError("mention");
          }}
          placeholder="Ex. Mention Bien"
          error={errors.mention}
        />
      </form>
    </Dialog>
  );
};
