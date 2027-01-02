/**
 * Espace Formateur Academy — le menu est rendu par DashboardLayout (config/menus.ts).
 * Onglets : courses · students · assignments · earnings (royalties) · profile.
 * Données : chargées via useTrainerCourses depuis l'API formateur (SES formations, SES inscrits uniquement) —
 * GET /api/trainer/courses, GET /api/trainer/students ; écritures via `trainerApi` (services/api/endpoints/trainer).
 * Les listes sont aussi remontées au parent (compteurs du tableau de bord).
 */
import React, { useState } from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { EyeOff, GraduationCap, Plus, Trash2 } from "lucide-react";
import { Button, ConfirmDialog, Notice } from "@/shared/ui";
import { FormateurCourseUploadForm } from "../FormateurCourseUploadForm";
import { TrainerStudentsPanel } from "../TrainerStudentsPanel";
import { CourseStudio } from "@/features/classroom";
import { TrainerEarningsPanel } from "../TrainerEarningsPanel";
import { FormateurProfileEditor } from "../FormateurProfileEditor";
import { TrialNotice } from "@/shared/components/workspace/SpaceKit";
import { TabHeader } from "@/shared/components/workspace";
import { useTrainerCourses } from "./useTrainerCourses";
import { buildCourseColumns, renderCourseActions } from "./courseColumns";
import { CoursesOverview } from "./CoursesOverview";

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
  setFormateurCourses,
  setFormateurStudents,
  setFormateurBalance,
  setSelectedCoursePreview,
}) => {
  const tab = formateurTab === "royalties" ? "earnings" : formateurTab;
  const data = useTrainerCourses(setFormateurCourses, setFormateurStudents);
  const { toDelete, setToDelete, error, setError, info, setInfo } = data;
  const [editing, setEditing] = useState<any | null>(null);
  /** Formation ouverte dans le studio (programme, séances, devoirs, corrections) */
  const [studio, setStudio] = useState<{ id: string; title: string } | null>(null);
  const [bulkDeleteRows, setBulkDeleteRows] = useState<{ rows: any[]; clear: () => void } | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  /* ---------- Formations ---------- */
  const courseColumns = buildCourseColumns(currency, setSelectedCoursePreview);
  const courseActions = renderCourseActions({
    onStudio: setStudio,
    onPreview: setSelectedCoursePreview,
    onTogglePublish: data.togglePublish,
    onEdit: setEditing,
    onDelete: setToDelete,
  });

  // Fin d'essai : formules et prix servis par le serveur, dans « Mon abonnement ».
  const subscribe = () => setFormateurTab("subscription");

  const newModuleButton = (
    <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setFormateurTab("assignments")}>
      Nouveau module
    </Button>
  );

  return (
    <div className="w-full min-w-0 space-y-5">
      {sessionActions.isProFreeTrialActive() && !getSession().user.proApproved && (
        <TrialNotice expiresAt={getSession().user.trialExpiresAt} spaceLabel="Formateur" onSubscribe={subscribe} />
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
                data.upsertCourse(c);
                setEditing(null);
                setInfo(`« ${c.title} » a été mise à jour.`);
              }}
              onWhatsAppGroupSaved={data.upsertCourse}
              onCancel={() => setEditing(null)}
            />
          </>
        ) : (
          <CoursesOverview
            courses={data.courses}
            enrollmentsCount={data.enrollments.length}
            learners={data.learners}
            loading={data.loadingCourses}
            columns={courseColumns}
            actions={courseActions}
            bulkActions={[
              {
                label: "Masquer",
                icon: <EyeOff className="h-4 w-4" />,
                onClick: (r, clear) => void data.bulkSetStatus(r, "BROUILLON").then(clear),
              },
              {
                label: "Publier",
                icon: <GraduationCap className="h-4 w-4" />,
                onClick: (r, clear) => void data.bulkSetStatus(r, "PUBLIE").then(clear),
              },
              {
                label: "Supprimer",
                icon: <Trash2 className="h-4 w-4" />,
                tone: "danger",
                onClick: (r, clear) => setBulkDeleteRows({ rows: r, clear }),
              },
            ]}
            newModuleButton={newModuleButton}
            onStudents={() => setFormateurTab("students")}
          />
        ))}

      {/* ---------------- Inscrits & certifications ---------------- */}
      {tab === "students" && (
        <TrainerStudentsPanel
          enrollments={data.enrollments}
          loading={data.loadingStudents}
          onChanged={data.upsertEnrollment}
        />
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
            onCourseCreated={data.upsertCourse}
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
        onConfirm={data.confirmDelete}
        loading={data.deleting}
        danger
        title="Supprimer cette formation ?"
        message={toDelete ? `« ${toDelete.title} » sera retirée définitivement du catalogue Academy.` : undefined}
        confirmLabel="Supprimer"
      />
      <ConfirmDialog
        open={!!bulkDeleteRows}
        onClose={() => setBulkDeleteRows(null)}
        onConfirm={async () => {
          if (!bulkDeleteRows) return;
          setBulkDeleting(true);
          await data.bulkDelete(bulkDeleteRows.rows);
          setBulkDeleting(false);
          bulkDeleteRows.clear();
          setBulkDeleteRows(null);
        }}
        loading={bulkDeleting}
        danger
        title={`Supprimer ${bulkDeleteRows?.rows.length ?? 0} formation(s) ?`}
        message="Les formations sélectionnées seront supprimées (ou archivées si elles ont des inscrits)."
        confirmLabel="Supprimer"
      />
    </div>
  );
};
