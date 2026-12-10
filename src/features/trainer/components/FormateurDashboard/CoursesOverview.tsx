/** Onglet « Mes formations » : compteurs + tableau des modules. */
import React from "react";
import { BookOpen, GraduationCap, Users } from "lucide-react";
import { EmptyState, StatCard, DataTable, type DataTableBulkAction, type DataTableColumn } from "@/shared/ui";
import { TabHeader } from "@/shared/components/workspace";

interface CoursesOverviewProps {
  courses: any[];
  enrollmentsCount: number;
  learners: number;
  loading: boolean;
  columns: DataTableColumn<any>[];
  actions: (course: any) => React.ReactNode;
  bulkActions?: DataTableBulkAction<any>[];
  newModuleButton: React.ReactNode;
  onStudents: () => void;
}

export const CoursesOverview: React.FC<CoursesOverviewProps> = ({
  courses,
  enrollmentsCount,
  learners,
  loading,
  columns,
  actions,
  bulkActions,
  newModuleButton,
  onStudents,
}) => (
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
        value={enrollmentsCount}
        label="Inscriptions"
        tone="gold"
      />
      <div>
        <StatCard
          icon={<Users className="h-5 w-5" />}
          value={learners}
          label="Apprenants suivis"
          tone="info"
          onClick={onStudents}
        />
      </div>
    </div>
    <DataTable
      label="Mes formations"
      rows={courses}
      columns={columns}
      rowKey={(c) => String(c.id)}
      actions={actions}
      bulkActions={bulkActions}
      loading={loading}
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
);
