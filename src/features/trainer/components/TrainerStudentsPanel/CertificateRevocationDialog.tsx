import React, { useEffect, useState } from "react";
import { Award } from "lucide-react";
import { Button, Dialog, Notice } from "@/shared/ui";
import { trainerApi, type TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";

export const CertificateRevocationDialog: React.FC<{
  enrollment: TrainerEnrollmentDTO | null;
  onClose: () => void;
  onRevoked: (enrollment: TrainerEnrollmentDTO) => void;
}> = ({ enrollment, onClose, onRevoked }) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [enrollment]);

  if (!enrollment) return null;

  const revoke = async () => {
    setSaving(true);
    const result = await trainerApi.revokeCertificate(enrollment.id);
    setSaving(false);
    if (!result.ok || !result.data?.enrollment) {
      setError(result.error || "Certificat non révoqué.");
      return;
    }
    onRevoked(result.data.enrollment);
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title="Révoquer le certificat ?"
      description={`${enrollment.studentName} · ${enrollment.courseTitle}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Annuler
          </Button>
          <Button variant="danger" loading={saving} icon={<Award className="h-4 w-4" />} onClick={() => void revoke()}>
            Révoquer
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-ink-700">
        {error && <Notice tone="error">{error}</Notice>}
        <p>Le certificat ne sera plus valide et son PDF sera retiré des documents en ligne.</p>
        <p>
          L’historique de délivrance et de révocation sera conservé. Les copies déjà téléchargées ne peuvent pas être
          retirées.
        </p>
      </div>
    </Dialog>
  );
};
