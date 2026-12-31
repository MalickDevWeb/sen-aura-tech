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
  const [resetProgress, setResetProgress] = useState(false);

  useEffect(() => {
    setError(null);
    setResetProgress(false);
  }, [enrollment]);

  if (!enrollment) return null;

  const revoke = async () => {
    setSaving(true);
    const result = await trainerApi.revokeCertificate(enrollment.id, resetProgress);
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
        <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-ink-800">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-navy-700"
            checked={resetProgress}
            onChange={(event) => setResetProgress(event.target.checked)}
          />
          <span>
            <span className="block font-semibold">Réinitialiser aussi sa progression</span>
            <span className="mt-1 block text-xs">
              Les leçons terminées seront effacées et les anciennes tentatives, rendus et notes ne compteront plus dans
              le suivi actif. L’apprenant pourra reprendre depuis le début. L’historique reste conservé pour audit.
            </span>
          </span>
        </label>
      </div>
    </Dialog>
  );
};
