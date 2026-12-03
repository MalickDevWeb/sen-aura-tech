/**
 * Espace Formateur Academy — le menu est rendu par DashboardLayout (config/menus.ts).
 * Onglets : courses · students · assignments · earnings (royalties) · profile.
 * Données : chargées ici depuis l'API formateur (SES formations, SES inscrits uniquement) —
 * GET /api/trainer/courses, GET /api/trainer/students ; écritures via `trainerApi` (services/api/endpoints/trainer).
 * Les listes sont aussi remontées au parent (compteurs du tableau de bord).
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Eye, EyeOff, GraduationCap, LayoutList, Pencil, Plus, Trash2, Users } from "lucide-react";
import { store } from "@/shared/state/store";
import { formatCurrency } from "@/config/constants";
import { getActiveSystemConfig } from "@/config/system-config";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  StatCard,
  DataTable,
  Notice,
  type DataTableColumn,
} from "@/shared/ui";
import { FormateurCourseUploadForm } from "./FormateurCourseUploadForm";
import { TrainerStudentsPanel } from "./TrainerStudentsPanel";
import { CourseStudio } from "@/features/classroom";
import { TrainerEarningsPanel } from "./TrainerEarningsPanel";
import { coursePrice, normalizeCourse } from "../utils/courseHelpers";
import { trainerApi, type TrainerCourseDTO, type TrainerEnrollmentDTO } from "@/services/api/endpoints/trainer";
import { FormateurProfileEditor } from "./FormateurProfileEditor";
import { MediaThumb, TrialNotice } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";

interface FormateurDashboardProps {
  formateurTab: string;
  setFormateurTab: (tab: string) => void;
  currency: "FCFA" | "EUR";
  onNavigate?: (view: string) => void;
  setConfirmConfig: (config: any) => void;
  formateurCourses: any[];
  setFormateurCourses: (courses: any[]) => void;
  formateurStudents: any[];
  setFormateurStudents: (students: any[]) => void;
  formateurBalance: number;
  setFormateurBalance: (balance: number) => void;
  issuedCertificates: string[];
  setIssuedCertificates: (certs: string[]) => void;
  setSelectedCoursePreview: (course: any) => void;
  setSelectedCertStudent: (student: any) => void;
}

export const FormateurDashboard: React.FC<FormateurDashboardProps> = ({
  formateurTab,
  setFormateurTab,
  currency,
  setConfirmConfig,
  setFormateurCourses,
  setFormateurStudents,
  setFormateurBalance,
  setSelectedCoursePreview,
}) => {
  const tab = formateurTab === "royalties" ? "earnings" : formateurTab;
  const [rawCourses, setRawCourses] = useState<TrainerCourseDTO[]>([]);
  const [enrollments, setEnrollments] = useState<TrainerEnrollmentDTO[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const courses = useMemo(() => rawCourses.map(normalizeCourse), [rawCourses]);
  const [editing, setEditing] = useState<any | null>(null);
  /** Formation ouverte dans le studio (programme, séances, devoirs, corrections) */
  const [studio, setStudio] = useState<{ id: string; title: string } | null>(null);
  const [toDelete, setToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const config = getActiveSystemConfig();

  // Remonte les listes au parent sans dépendre de l'identité de ses setters
  const pushCourses = useStableRef(setFormateurCourses);
  const pushStudents = useStableRef(setFormateurStudents);

  const loadCourses = useCallback(async () => {
    const r = await trainerApi.listCourses();
    setLoadingCourses(false);
    if (r.ok && r.data) {
      setRawCourses(r.data.courses);
      pushCourses.current(r.data.courses);
    } else setError(`Formations indisponibles : ${r.error}`);
  }, [pushCourses]);

  const loadStudents = useCallback(async () => {
    const r = await trainerApi.listStudents();
    setLoadingStudents(false);
    if (r.ok && r.data) {
      setEnrollments(r.data.enrollments);
      pushStudents.current(r.data.enrollments);
    } else setError(`Inscrits indisponibles : ${r.error}`);
  }, [pushStudents]);

  useEffect(() => {
    void loadCourses();
    void loadStudents();
  }, [loadCourses, loadStudents]);

  const commitCourses = (next: TrainerCourseDTO[]) => {
    setRawCourses(next);
    pushCourses.current(next);
  };
  const upsertCourse = (c: TrainerCourseDTO) => commitCourses([c, ...rawCourses.filter((x) => x.id !== c.id)]);
  const upsertEnrollment = (e: TrainerEnrollmentDTO) => {
    const next = enrollments.map((x) => (x.id === e.id ? e : x));
    setEnrollments(next);
    pushStudents.current(next);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const r = await trainerApi.deleteCourse(toDelete.id);
    setDeleting(false);
    if (r.ok) {
      commitCourses(rawCourses.filter((x) => x.id !== toDelete.id));
      setInfo(`« ${toDelete.title} » a été supprimée.`);
    } else setError(`Suppression impossible : ${r.error}`);
    setToDelete(null);
  };

  const togglePublish = async (c: TrainerCourseDTO) => {
    const status = c.status === "PUBLIE" ? "BROUILLON" : "PUBLIE";
    const r = await trainerApi.updateCourse(c.id, { status });
    if (r.ok && r.data?.course) {
      upsertCourse(r.data.course);
      setInfo(
        status === "PUBLIE"
          ? `« ${c.title} » est publiée sur l'Academy.`
          : `« ${c.title} » est repassée en brouillon (masquée du catalogue).`,
      );
    } else setError(`Statut non modifié : ${r.error}`);
  };

  /* ---------- Formations ---------- */
  const courseColumns: DataTableColumn<any>[] = [
    {
      key: "course",
      header: "Formation",
      primary: true,
      render: (c) => (
        <div className="flex min-w-0 items-center gap-3">
          <MediaThumb
            url={c.thumbnail || c.videoUrl}
            type={c.thumbnail ? "image" : c.videoUrl ? "video" : undefined}
            alt={c.title}
            onClick={() => setSelectedCoursePreview(c)}
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy-900">{c.title}</p>
            <p className="truncate text-[12.5px] text-ink-500">{[c.category, c.level].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Statut",
      aside: true,
      render: (c) => (c.status === "PUBLIE" ? <Badge tone="success">Publiée</Badge> : <Badge>Brouillon</Badge>),
    },
    { key: "duration", header: "Durée", render: (c) => <span className="text-ink-700">{c.duration || "—"}</span> },
    {
      key: "price",
      header: "Tarif",
      align: "right",
      render: (c) => (
        <span className="font-semibold">
          {coursePrice(c) > 0 ? formatCurrency(coursePrice(c), currency) : "Gratuit"}
        </span>
      ),
    },
    {
      key: "students",
      header: "Inscrits",
      align: "center",
      render: (c) => <Badge tone={(c.enrollmentsCount ?? 0) > 0 ? "gold" : "neutral"}>{c.enrollmentsCount ?? 0}</Badge>,
    },
  ];

  const courseActions = (c: any) => (
    <>
      <Button
        size="sm"
        variant="secondary"
        icon={<LayoutList className="h-4 w-4" />}
        title="Programme, séances en direct, devoirs et corrections"
        onClick={() => setStudio(c)}
      >
        Gérer
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Aperçu de ${c.title}`}
        title="Aperçu"
        onClick={() => setSelectedCoursePreview(c)}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={c.status === "PUBLIE" ? `Dépublier ${c.title}` : `Publier ${c.title}`}
        title={c.status === "PUBLIE" ? "Repasser en brouillon" : "Publier"}
        onClick={() => togglePublish(c)}
      >
        {c.status === "PUBLIE" ? <EyeOff className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Modifier ${c.title}`}
        title="Modifier"
        onClick={() => setEditing(c)}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Supprimer ${c.title}`}
        title="Supprimer"
        className="text-danger-500"
        onClick={() => setToDelete(c)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </>
  );

  const learners = useMemo(() => new Set(enrollments.map((e) => e.userId || e.studentName)).size, [enrollments]);

  const subscribe = () =>
    setConfirmConfig({
      isAlert: true,
      title: "Abonnement formateur",
      message: `Pour garder vos modules en ligne après l'essai gratuit, réglez l'abonnement formateur (25 000 FCFA/mois) par Wave ou Orange Money au ${config.contacts?.whatsapp || "numéro SEN AURA TECH"}.`,
      onConfirm: () => {},
    });

  const newModuleButton = (
    <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setFormateurTab("assignments")}>
      Nouveau module
    </Button>
  );

  return (
    <div className="w-full min-w-0 space-y-5">
      {store.isProFreeTrialActive() && !store.currentUser.proApproved && (
        <TrialNotice expiresAt={store.currentUser.trialExpiresAt} spaceLabel="Formateur" onSubscribe={subscribe} />
      )}

      {error && (
        <Notice tone="error" onClose={() => setError(null)}>
          {error}
        </Notice>
      )}
      {info && (
        <Notice tone="success" onClose={() => setInfo(null)}>
          {info}
        </Notice>
      )}

      {/* ---------------- Mes formations ---------------- */}
      {tab === "courses" && studio && (
        <CourseStudio courseId={studio.id} courseTitle={studio.title} onBack={() => setStudio(null)} />
      )}
      {tab === "courses" &&
        !studio &&
        (editing ? (
          <>
            <TabHeader title="Modifier la formation" subtitle={editing.title} />
            <FormateurCourseUploadForm
              key={editing.id}
              course={editing}
              currency={currency}
              onCourseCreated={(c) => {
                upsertCourse(c);
                setEditing(null);
                setInfo(`« ${c.title} » a été mise à jour.`);
              }}
              onCancel={() => setEditing(null)}
            />
          </>
        ) : (
          <>
            <TabHeader
              title="Mes formations"
              subtitle="Vos modules sur SEN AURA Academy (publiés et brouillons) et leurs inscriptions."
              actions={newModuleButton}
            />
            <div className="grid grid-cols-3 gap-3">
              <StatCard icon={<BookOpen className="h-5 w-5" />} value={courses.length} label="Formations" tone="navy" />
              <StatCard
                icon={<GraduationCap className="h-5 w-5" />}
                value={enrollments.length}
                label="Inscriptions"
                tone="gold"
              />
              <div>
                <StatCard
                  icon={<Users className="h-5 w-5" />}
                  value={learners}
                  label="Apprenants suivis"
                  tone="info"
                  onClick={() => setFormateurTab("students")}
                />
              </div>
            </div>
            <DataTable
              label="Mes formations"
              rows={courses}
              columns={courseColumns}
              rowKey={(c) => String(c.id)}
              actions={courseActions}
              loading={loadingCourses}
              empty={
                <EmptyState
                  icon={<BookOpen className="h-5 w-5" />}
                  title="Aucune formation publiée"
                  text="Créez votre premier module avec sa bannière ou sa vidéo de présentation."
                  action={newModuleButton}
                />
              }
            />
          </>
        ))}

      {/* ---------------- Inscrits & certifications ---------------- */}
      {tab === "students" && (
        <TrainerStudentsPanel enrollments={enrollments} loading={loadingStudents} onChanged={upsertEnrollment} />
      )}

      {/* ---------------- Publier un module ---------------- */}
      {tab === "assignments" && (
        <>
          <TabHeader
            title="Publier un nouveau module"
            subtitle="Renseignez le module, ajoutez vos médias puis publiez : il apparaît aussitôt sur l'Academy (ou reste en brouillon)."
          />
          <FormateurCourseUploadForm
            currency={currency}
            onCourseCreated={upsertCourse}
            onCancel={() => setFormateurTab("courses")}
          />
        </>
      )}

      {/* ---------------- Portefeuille & honoraires ---------------- */}
      {tab === "earnings" && <TrainerEarningsPanel currency={currency} onBalance={setFormateurBalance} />}

      {/* ---------------- Profil formateur ---------------- */}
      {tab === "profile" && <FormateurProfileEditor currency={currency} />}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        danger
        title="Supprimer cette formation ?"
        message={toDelete ? `« ${toDelete.title} » sera retirée définitivement du catalogue Academy.` : undefined}
        confirmLabel="Supprimer"
      />
    </div>
  );
};

/** Référence stable vers la dernière version d'une fonction (setters du parent). */
function useStableRef<T>(value: T): React.MutableRefObject<T> {
  const ref = React.useRef(value);
  ref.current = value;
  return ref;
}
