/** Fenêtre « Progression de l'apprenant » (PUT /api/trainer/enrollments/:id). */
import React, { useState } from "react";
import { Button, Dialog, Input, Notice } from "@/shared/ui";
import { useValidatedForm } from "@/shared/validation";
import { progressSchema } from "@/services/api/contract/domains/academy.schemas";
import { trainerApi, type TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";

export const ProgressDialog: React.FC<{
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
