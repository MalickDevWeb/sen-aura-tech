import React, { useEffect, useState } from "react";
import { useCan } from "@/shared/shell";
import { Award, BookOpen, Eye, EyeOff, GraduationCap, Plus, Trash2, Users } from "lucide-react";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { adminCourseCreateSchema, courseUpdateSchema } from "@/services/api/contract/domains/academy.schemas";
import { validate } from "@/shared/validation";
import { Button, Card, CardHeader, StatCard, DataTable, useNotice } from "@/shared/ui";
import { AdminFormDialog } from "../../AdminFormDialog";
import { AdminAcademyPayments } from "../../AdminAcademyPayments";
import { useAdminConfirm } from "../../../hooks/useAdminFeedback";
import { allowIf } from "../../../hooks/teamGate";
import { type AdminDashboardProps } from "../../../types";
import { COURSE_FIELDS, courseColumns as buildCourseColumns, isPublished, studentColumns } from "./columns";

export const AdminAcademyTab: React.FC<AdminDashboardProps> = ({
  formateurCourses,
  setFormateurCourses,
  formateurStudents,
  setSelectedCertStudent,
  currency,
}) => {
  const { confirm, confirmDialog } = useAdminConfirm();
  const { notify, noticeEl } = useNotice();
  const [creating, setCreating] = useState(false);
  const canCreate = useCan("academy.formations", "creer");
  const canEdit = useCan("academy.formations", "modifier");
  const canDelete = useCan("academy.formations", "supprimer");
  // Copie locale : le parent ne fournit pas toujours de setter (les mises à jour restent visibles ici).
  const [courses, setCourses] = useState<any[]>(formateurCourses);
  useEffect(() => setCourses(formateurCourses), [formateurCourses]);
  // Catalogue complet (brouillons compris) depuis le serveur.
  useEffect(() => {
    let alive = true;
    void adminCoursesApi.list().then((res) => {
      if (alive && res.ok && Array.isArray(res.data?.courses)) setCourses(res.data.courses);
    });
    return () => {
      alive = false;
    };
  }, []);
  const commit = (next: any[]) => {
    setCourses(next);
    setFormateurCourses?.(next);
  };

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

  const deleteCourse = (c: any) =>
    confirm({
      title: "Supprimer cette formation ?",
      message: `« ${c.title} » sera retirée de l'Academy.`,
      danger: true,
      onConfirm: async () => {
        const res = await adminCoursesApi.remove(String(c.id));
        if (!res.ok) return notify("error", `Suppression impossible : ${res.error}`);
        commit(courses.filter((item) => item.id !== c.id));
        notify(
          "success",
          res.data?.archived
            ? `« ${c.title} » : formation archivée (elle a des inscrits).`
            : `« ${c.title} » supprimée.`,
        );
      },
    });

  const courseColumns = buildCourseColumns(currency);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<BookOpen className="h-5 w-5" />} value={courses.length} label="Formations" />
        <StatCard
          icon={<Eye className="h-5 w-5" />}
          value={courses.filter(isPublished).length}
          label="Publiées"
          tone="success"
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          value={formateurStudents.length}
          label="Apprenants"
          tone="info"
        />
        <StatCard
          icon={<Award className="h-5 w-5" />}
          value={formateurStudents.filter((s) => s.progress === 100).length}
          label="Formations terminées"
          tone="gold"
        />
      </div>

      {noticeEl}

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
          toolbar={
            canCreate && (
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
            allowIf(canEdit, {
              label: (c) => (isPublished(c) ? "Masquer" : "Publier"),
              icon: <EyeOff className="h-4 w-4" />,
              onClick: togglePublish,
            }),
            allowIf(canDelete, {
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
          actions={
            setSelectedCertStudent
              ? [
                  {
                    label: "Aperçu du certificat",
                    icon: <Award className="h-4 w-4" />,
                    hidden: (s) => s.progress !== 100,
                    onClick: (s) => setSelectedCertStudent(s),
                  },
                ]
              : []
          }
          empty={{
            icon: <Users className="h-5 w-5" />,
            title: "Aucun apprenant inscrit",
            text: "Les clients inscrits à une formation apparaîtront ici.",
          }}
        />
      </Card>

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
      {confirmDialog}
    </div>
  );
};
