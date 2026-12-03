import React, { useEffect, useState } from "react";
import { Award, BookOpen, Eye, EyeOff, GraduationCap, Plus, Trash2, Users } from "lucide-react";
import { adminCoursesApi } from "@/services/api/endpoints/academy";
import { adminCourseCreateSchema, courseUpdateSchema } from "@/services/api/contract/domains/academy.schemas";
import { validate } from "@/shared/validation";
import { formatCurrency } from "@/config/constants";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  StatCard,
  UserAvatar,
  DataTable,
  type DataTableColumn,
  useNotice,
} from "@/shared/ui";
import { AdminFormDialog, type AdminField } from "../AdminFormDialog";
import { AdminAcademyPayments } from "../AdminAcademyPayments";
import { useAdminConfirm } from "../../hooks/useAdminFeedback";
import { type AdminDashboardProps } from "../../types";

const COURSE_FIELDS: AdminField[] = [
  { name: "title", label: "Titre de la formation", required: true },
  { name: "category", label: "Catégorie", required: true, placeholder: "Ex. IA & Data" },
  {
    name: "priceFCFA",
    label: "Prix (FCFA)",
    type: "number",
    required: true,
    min: 0,
    hint: "0 pour une formation gratuite",
  },
  { name: "duration", label: "Durée", placeholder: "Ex. 20 heures" },
  {
    name: "level",
    label: "Niveau",
    type: "select",
    options: ["Tous niveaux", "Débutant", "Intermédiaire", "Avancé"].map((v) => ({ value: v, label: v })),
  },
  {
    name: "status",
    label: "Publication",
    type: "select",
    options: [
      { value: "BROUILLON", label: "Brouillon" },
      { value: "PUBLIE", label: "Publier maintenant" },
    ],
  },
  { name: "description", label: "Description", type: "textarea" },
];

const isPublished = (c: any) => ["PUBLIE", "PUBLIÉ", "PUBLISHED"].includes(String(c.status).toUpperCase());
const coursePrice = (c: any) => Number(c.price ?? c.priceFCFA) || 0;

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
        notify("success", `« ${c.title} » supprimée.`);
      },
    });

  const courseColumns: DataTableColumn<any>[] = [
    {
      key: "course",
      header: "Formation",
      primary: true,
      render: (c) => (
        <span className="flex min-w-0 items-center gap-3">
          {c.coverImage || c.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={c.coverImage || c.image}
              alt=""
              className="h-11 w-14 shrink-0 rounded-xl border border-ink-100 object-cover"
            />
          ) : (
            <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <GraduationCap className="h-5 w-5" />
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy-900">{c.title || c.name}</span>
            <span className="block truncate text-[12.5px] text-ink-600">
              {[c.instructorName || c.instructor, c.duration].filter(Boolean).join(" · ") || "—"}
            </span>
          </span>
        </span>
      ),
    },
    { key: "category", header: "Catégorie", render: (c) => c.category || "—" },
    { key: "enrolled", header: "Inscrits", render: (c) => Number(c.enrolled ?? c.studentsCount) || 0 },
    {
      key: "price",
      header: "Prix",
      className: "whitespace-nowrap",
      render: (c) => (coursePrice(c) ? formatCurrency(coursePrice(c), currency) : "Gratuit"),
    },
    {
      key: "status",
      header: "Statut",
      render: (c) => (isPublished(c) ? <Badge tone="success">Publiée</Badge> : <Badge>Brouillon</Badge>),
    },
  ];

  const studentColumns: DataTableColumn<any>[] = [
    {
      key: "student",
      header: "Apprenant",
      primary: true,
      render: (s) => (
        <span className="flex min-w-0 items-center gap-3">
          <UserAvatar name={s.name || s.fullName} size={36} />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy-900">{s.name || s.fullName}</span>
            <span className="block truncate text-[12.5px] text-ink-600">{s.phone || s.email || "—"}</span>
          </span>
        </span>
      ),
    },
    {
      key: "course",
      header: "Formation",
      render: (s) => s.course || (Array.isArray(s.enrolledCourses) ? `${s.enrolledCourses.length} formation(s)` : "—"),
    },
    {
      key: "progress",
      header: "Progression",
      render: (s) =>
        typeof s.progress === "number" ? (
          <span className="flex items-center gap-2">
            <span className="h-2 w-20 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
              <span
                className="block h-full rounded-full bg-gold-500"
                style={{ width: `${Math.min(100, s.progress)}%` }}
              />
            </span>
            <span className="text-[12.5px] font-semibold">{s.progress}%</span>
          </span>
        ) : (
          "—"
        ),
    },
  ];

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
            <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
              Nouvelle formation
            </Button>
          }
          actions={[
            {
              label: (c) => (isPublished(c) ? "Masquer" : "Publier"),
              icon: <EyeOff className="h-4 w-4" />,
              onClick: togglePublish,
            },
            { label: "Supprimer", icon: <Trash2 className="h-4 w-4" />, tone: "danger", onClick: deleteCourse },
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
