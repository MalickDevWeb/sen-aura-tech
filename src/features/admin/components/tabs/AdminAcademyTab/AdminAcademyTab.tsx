import React, { useEffect, useState } from "react";
import { useRights } from "@/shared/shell";
import { EyeOff, GraduationCap, Plus, Trash2, Users } from "lucide-react";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { adminCourseCreateSchema, courseUpdateSchema } from "@/services/api/contract/domains/academy.schemas";
import { validate } from "@/shared/validation";
import { Button, Card, CardHeader, DataTable, useNotice } from "@/shared/ui";
import { AdminFormDialog } from "../../AdminFormDialog";
import { AdminAcademyPayments } from "../../AdminAcademyPayments";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { allowIf } from "../../../hooks/teamGate";
import { type AdminDashboardProps } from "../../../types";
import { AcademyStats } from "./AcademyStats";
import { AdminAcademyCohortesPanel } from "./AdminAcademyCohortesPanel";
import { certificateActions, createCertificateAction, createCertificateRevocationAction } from "./certificateActions";
import { COURSE_FIELDS, courseColumns as buildCourseColumns, isPublished, studentColumns } from "./columns";
import { useBulkCourseActions, useCourseTrash } from "./useCourseTrash";

export const AdminAcademyTab: React.FC<AdminDashboardProps> = ({
  formateurCourses,
  setFormateurCourses,
  formateurStudents,
  setFormateurStudents,
  setSelectedCertStudent,
  currency,
}) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const [creating, setCreating] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const can = useRights({
    courses: ["academy.formations", "lire"],
    create: ["academy.formations", "creer"],
    edit: ["academy.formations", "modifier"],
    remove: ["academy.formations", "supprimer"],
    students: ["academy.inscriptions", "lire"],
  });
  // Copie locale : le parent ne fournit pas toujours de setter (les mises à jour restent visibles ici).
  const [courses, setCourses] = useState<any[]>(formateurCourses);
  useEffect(() => setCourses(formateurCourses), [formateurCourses]);
  // Catalogue complet (brouillons compris) depuis le serveur.
  useEffect(() => {
    if (!can.courses) return;
    let alive = true;
    void adminCoursesApi.list().then((res) => {
      if (alive && res.ok && Array.isArray(res.data?.courses)) setCourses(res.data.courses);
    });
    return () => {
      alive = false;
    };
  }, [can.courses]);
  const commit = (next: any[]) => {
    setCourses(next);
    setFormateurCourses?.(next);
  };
  const deleteCourse = useCourseTrash(courses, commit, confirm, notify);
  const { bulkSetStatus, bulkDeleteCourses } = useBulkCourseActions(courses, commit, confirm, notify);

  const createCourse = async (_v: Record<string, string>, data: any) => {
    const res = await adminCoursesApi.create(data);
    if (!res.ok || !res.data?.course)
      return { error: `Formation non créée : ${res.error}`, fieldErrors: (res.data as any)?.fieldErrors };
    commit([res.data.course, ...courses]);
    notify("success", `Formation « ${res.data.course.title} » créée.`);
  };

  const togglePublish = async (c: any) => {
    const status = isPublished(c) ? "BROUILLON" : "PUBLIE";
    const checked = validate(courseUpdateSchema, { status });
    if (!checked.ok) return notify("error", Object.values(checked.errors)[0] || "Statut invalide.");
    const res = await adminCoursesApi.update(String(c.id), checked.data);
    if (!res.ok) return notify("error", `Statut non modifié : ${res.error}`);
    commit(courses.map((item) => (item.id === c.id ? { ...item, ...(res.data?.course ?? {}), status } : item)));
    notify("success", `« ${c.title} » ${status === "PUBLIE" ? "publiée" : "masquée"}.`);
  };

  const issueCertificate = createCertificateAction(formateurStudents, setFormateurStudents, confirm, notify);
  const revokeCertificate = createCertificateRevocationAction(formateurStudents, setFormateurStudents, confirm, notify);

  const courseColumns = buildCourseColumns(currency);

  return (
    <div className="space-y-5">
      <AcademyStats courses={courses} students={formateurStudents} show={can} />

      {noticeEl}

      {can.courses && (
        <Card padding="lg">
          <CardHeader title={`Formations (${courses.length})`} />
          <DataTable
            pageSize={10}
            label="Formations"
            rows={courses}
            rowKey={(c) => String(c.id)}
            columns={courseColumns}
            searchText={(c) => `${c.title ?? c.name ?? ""} ${c.category ?? ""} ${c.instructorName ?? ""}`}
            searchPlaceholder="Rechercher une formation…"
            filters={[
              { id: "ALL", label: "Toutes" },
              { id: "PUB", label: "Publiées", match: isPublished },
              { id: "DRAFT", label: "Brouillons", match: (c) => !isPublished(c) },
            ]}
            bulkActions={[
              ...(can.edit
                ? [
                    {
                      label: "Masquer",
                      icon: <EyeOff className="h-4 w-4" />,
                      onClick: (r: any[], clear: () => void) => bulkSetStatus(r, "BROUILLON", clear),
                    },
                    {
                      label: "Publier",
                      icon: <GraduationCap className="h-4 w-4" />,
                      onClick: (r: any[], clear: () => void) => bulkSetStatus(r, "PUBLIE", clear),
                    },
                  ]
                : []),
              ...(can.remove
                ? [
                    {
                      label: "Supprimer",
                      icon: <Trash2 className="h-4 w-4" />,
                      tone: "danger" as const,
                      onClick: bulkDeleteCourses,
                    },
                  ]
                : []),
            ]}
            toolbar={
              can.create && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={() => setCreating(true)}
                >
                  Nouvelle formation
                </Button>
              )
            }
            actions={[
              allowIf(can.courses, {
                label: "Cohortes & places",
                icon: <Users className="h-4 w-4" />,
                onClick: (c: any) => setSelectedCourseId(String(c.id)),
              }),
              allowIf(can.edit, {
                label: (c) => (isPublished(c) ? "Masquer" : "Publier"),
                icon: <EyeOff className="h-4 w-4" />,
                onClick: togglePublish,
              }),
              allowIf(can.remove, {
                label: "Supprimer",
                icon: <Trash2 className="h-4 w-4" />,
                tone: "danger",
                onClick: deleteCourse,
              }),
            ]}
            empty={{
              icon: <GraduationCap className="h-5 w-5" />,
              title: "Aucune formation",
              text: "Créez une formation ou attendez les publications des formateurs.",
            }}
          />
        </Card>
      )}

      {can.students && (
        <Card padding="lg">
          <CardHeader title={`Apprenants (${formateurStudents.length})`} />
          <DataTable
            pageSize={10}
            label="Apprenants"
            rows={formateurStudents}
            rowKey={(s) => String(s.id)}
            columns={studentColumns}
            searchText={(s) => `${s.name ?? s.fullName ?? ""} ${s.phone ?? ""} ${s.course ?? ""}`}
            searchPlaceholder="Rechercher un apprenant…"
            actions={certificateActions(can.edit, setSelectedCertStudent, issueCertificate, revokeCertificate)}
            empty={{
              icon: <Users className="h-5 w-5" />,
              title: "Aucun apprenant inscrit",
              text: "Les clients inscrits à une formation apparaîtront ici.",
            }}
          />
        </Card>
      )}
      <AdminFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nouvelle formation"
        fields={COURSE_FIELDS}
        schema={adminCourseCreateSchema}
        submitLabel="Créer la formation"
        onSubmit={createCourse}
      />
      <AdminAcademyPayments currency={currency} />
      {can.courses && (
        <AdminAcademyCohortesPanel
          courses={courses}
          selectedCourseId={selectedCourseId}
          onSelectCourseId={setSelectedCourseId}
          notify={notify}
        />
      )}
      {confirmDialog}
    </div>
  );
};
