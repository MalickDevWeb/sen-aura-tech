/** Fenêtre « Délivrer le certificat » (POST /api/trainer/enrollments/:id/certificate). */
import React, { useState } from "react";
import { Award } from "lucide-react";
import { Button, Dialog, Input, Notice } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { certificateIssueSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi, type TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";

export const CertificateDialog: React.FC<{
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
      title={enrollment.certificateRevoked ? "Délivrer un nouveau certificat" : "Délivrer le certificat"}
      description={`${enrollment.studentName} · ${enrollment.courseTitle}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button type="submit" form={formId} variant="secondary" loading={saving} icon={<Award className="h-4 w-4" />}>
            {enrollment.certificateRevoked ? "Délivrer un nouveau certificat" : "Délivrer"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="space-y-3">
        {error && <Notice tone="error">{error}</Notice>}
        <p className="text-[13.5px] text-ink-700">
          {enrollment.certificateRevoked
            ? "Un nouveau numéro sera attribué. L’ancien certificat restera révoqué et archivé."
            : "Un numéro unique sera attribué. Le certificat sera aussitôt vérifiable publiquement sur SEN AURA Academy."}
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
