import React, { useState } from "react";
import { Classroom } from "@/features/classroom";
import { GraduationCap } from "lucide-react";
import { Button } from "@/shared/ui";
import { StudentDashTab } from "@/features/academy";
import { TabHeader } from "@/shared/components/workspace";

interface ClientCoursesTabProps {
  /** Nombre d'inscriptions du compte (useMyEnrollments de l'Academy). */
  count: number;
  loading?: boolean;
  onNavigate?: (tab: string) => void;
}

export const ClientCoursesTab: React.FC<ClientCoursesTabProps> = ({ count, loading, onNavigate }) => {
  const goAcademy = onNavigate ? () => onNavigate("academy") : undefined;
  // Formation ouverte dans la salle de classe (leçons, séances en direct, devoirs et quiz)
  const [openCourse, setOpenCourse] = useState<string | null>(null);

  if (openCourse) return <Classroom courseId={openCourse} onBack={() => setOpenCourse(null)} />;

  return (
    <div className="space-y-5">
      <TabHeader
        title="Mes formations"
        count={loading && count === 0 ? undefined : count}
        subtitle="Vos formations SEN AURA Academy : développement, IA, réseaux et cloud."
        actions={
          goAcademy && (
            <Button variant="outline" size="sm" icon={<GraduationCap className="h-4 w-4" />} onClick={goAcademy}>
              Explorer les formations
            </Button>
          )
        }
      />
      {/* Liste, progression et certificats : StudentDashTab (Academy) lit GET /api/courses/my-enrollments. */}
      <StudentDashTab onBrowseCatalog={goAcademy} onOpenCourse={(id: string) => setOpenCourse(id)} />
    </div>
  );
};
