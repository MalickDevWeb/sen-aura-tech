import { Award } from "lucide-react";
import { canIssueCertificate } from "@/domains/academy";
import { trainerApi } from "@/services/api/endpoints/trainer";
import { useNotice } from "@/shared/ui";
import type { useAdminConfirm } from "../../../hooks/useAdminFeedback";

export function createCertificateAction(
  students: any[],
  setStudents: ((students: any[]) => void) | undefined,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  return (student: any) =>
    confirm({
      title: student.certificateRevoked ? "Délivrer un nouveau certificat ?" : "Délivrer le certificat ?",
      message: student.certificateRevoked
        ? `Un nouveau certificat sera créé pour ${student.name} et l’ancien restera révoqué.`
        : `Le certificat de ${student.name} pour « ${student.course} » sera créé immédiatement.`,
      onConfirm: async () => {
        const res = await trainerApi.issueCertificate(String(student.id));
        if (!res.ok || !res.data?.enrollment) return notify("error", `Certificat non délivré : ${res.error}`);
        const certificateId = res.data.enrollment.certificateId;
        const next = students.map((item) =>
          item.id === student.id ? { ...item, certificateId, certificateRevoked: false } : item,
        );
        setStudents?.(next);
        notify("success", `Certificat ${certificateId} délivré à ${student.name}.`);
      },
    });
}

export function createCertificateRevocationAction(
  students: any[],
  setStudents: ((students: any[]) => void) | undefined,
  confirm: ReturnType<typeof useAdminConfirm>["confirm"],
  notify: ReturnType<typeof useNotice>["notify"],
) {
  return (student: any) =>
    confirm({
      title: "Révoquer le certificat ?",
      message: `Le certificat de ${student.name} pour « ${student.course} » sera invalidé. L’historique sera conservé, mais les copies déjà téléchargées ne peuvent pas être retirées.`,
      onConfirm: async () => {
        const res = await trainerApi.revokeCertificate(String(student.id));
        if (!res.ok || !res.data?.enrollment) return notify("error", `Certificat non révoqué : ${res.error}`);
        const next = students.map((item) =>
          item.id === student.id ? { ...item, certificateId: undefined, certificateRevoked: true } : item,
        );
        setStudents?.(next);
        notify("success", `Certificat de ${student.name} révoqué. Son historique est conservé.`);
      },
    });
}

export function certificateActions(
  canEdit: boolean,
  setSelectedStudent: ((student: any) => void) | undefined,
  issueCertificate: (student: any) => void,
  revokeCertificate: (student: any) => void,
) {
  return [
    ...(canEdit
      ? [
          {
            label: "Délivrer le certificat",
            icon: <Award className="h-4 w-4" />,
            hidden: (student: any) =>
              !canIssueCertificate(student.progress, student.certificateId, student.certificateRevoked),
            onClick: (student: any) => void issueCertificate(student),
          },
          {
            label: "Révoquer le certificat",
            icon: <Award className="h-4 w-4" />,
            tone: "danger" as const,
            hidden: (student: any) => !student.certificateId || !!student.certificateRevoked,
            onClick: (student: any) => void revokeCertificate(student),
          },
        ]
      : []),
    ...(setSelectedStudent
      ? [
          {
            label: "Aperçu du certificat",
            icon: <Award className="h-4 w-4" />,
            hidden: (student: any) => student.progress !== 100,
            onClick: (student: any) => setSelectedStudent(student),
          },
        ]
      : []),
  ];
}
