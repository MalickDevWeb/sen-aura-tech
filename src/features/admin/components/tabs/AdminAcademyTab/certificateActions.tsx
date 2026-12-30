import { Award } from "lucide-react";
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
      title: "Délivrer le certificat ?",
      message: `Le certificat de ${student.name} pour « ${student.course} » sera créé immédiatement.`,
      onConfirm: async () => {
        const res = await trainerApi.issueCertificate(String(student.id));
        if (!res.ok || !res.data?.enrollment) return notify("error", `Certificat non délivré : ${res.error}`);
        const certificateId = res.data.enrollment.certificateId;
        const next = students.map((item) => (item.id === student.id ? { ...item, certificateId } : item));
        setStudents?.(next);
        notify("success", `Certificat ${certificateId} délivré à ${student.name}.`);
      },
    });
}

export function certificateActions(
  canEdit: boolean,
  setSelectedStudent: ((student: any) => void) | undefined,
  issueCertificate: (student: any) => void,
) {
  return [
    ...(canEdit
      ? [
          {
            label: "Délivrer le certificat",
            icon: <Award className="h-4 w-4" />,
            hidden: (student: any) => student.progress !== 100 || !!student.certificateId,
            onClick: (student: any) => void issueCertificate(student),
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
