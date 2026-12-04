/** Academy (admin) : chiffres clés. Espace « Équipe » : seuls ceux que le rôle peut lire (formations, inscriptions). */
import React from "react";
import { Award, BookOpen, Eye, Users } from "lucide-react";
import { StatCard } from "@/shared/ui";
import { isPublished } from "./columns";

interface AcademyStatsProps {
  courses: any[];
  students: any[];
  show: { courses: boolean; students: boolean };
}

export const AcademyStats: React.FC<AcademyStatsProps> = ({ courses, students, show }) => {
  if (!show.courses && !show.students) return null;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {show.courses && (
        <>
          <StatCard icon={<BookOpen className="h-5 w-5" />} value={courses.length} label="Formations" />
          <StatCard
            icon={<Eye className="h-5 w-5" />}
            value={courses.filter(isPublished).length}
            label="Publiées"
            tone="success"
          />
        </>
      )}
      {show.students && (
        <>
          <StatCard icon={<Users className="h-5 w-5" />} value={students.length} label="Apprenants" tone="info" />
          <StatCard
            icon={<Award className="h-5 w-5" />}
            value={students.filter((s) => s.progress === 100).length}
            label="Formations terminées"
            tone="gold"
          />
        </>
      )}
    </div>
  );
};
