/** « Mes formations » : certificat délivré (numéro + ouverture du certificat officiel vérifié par le serveur). */
import React, { useState } from "react";
import { Award } from "lucide-react";
import { Button } from "@/shared/ui";
import { certificatesApi } from "@/services/api/endpoints/certificates";
import { openCertificate } from "@/features/documents";

/** Certificat délivré : numéro + ouverture du certificat officiel (données publiques vérifiées par le serveur). */
export const CertificateButton: React.FC<{ number: string; category?: string }> = ({ number, category }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const show = async () => {
    setLoading(true);
    setError("");
    try {
      const r = await certificatesApi.verify(number);
      const cert = r.ok && r.data?.valid ? r.data.certificate : null;
      if (!cert) {
        setError("Certificat indisponible pour le moment. Réessayez dans un instant.");
        return;
      }
      openCertificate({
        id: cert.certificateNumber,
        studentName: cert.studentName,
        courseTitle: cert.courseTitle,
        issueDate: cert.issueDate,
        scoreOrMention: cert.scoreOrMention,
        instructorName: cert.instructorName,
        instructorTitle: cert.instructorTitle,
        hoursCount: cert.hoursCount,
        category: cert.category || category || cert.badgeTitle,
      });
    } catch {
      setError("Connexion impossible. Réessayez dans un instant.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="mt-3 flex flex-col items-start gap-2">
      <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-success-500">
        <Award className="h-4 w-4 shrink-0" aria-hidden="true" /> Certificat n° {number}
      </p>
      <Button size="sm" variant="outline" icon={<Award className="h-4 w-4" />} loading={loading} onClick={show}>
        Voir mon certificat
      </Button>
      {error && <p className="text-[12px] text-danger-500">{error}</p>}
    </div>
  );
};
