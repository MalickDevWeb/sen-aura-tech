import { BookOpen } from "lucide-react";
import { EmptyState } from "@/shared/ui";

export function ModuleScheduleNotice({ opensAt }: { opensAt: string }) {
  return (
    <p className="mt-1 text-[13px] text-ink-600">
      Un nouveau module ouvrira le {new Date(opensAt).toLocaleString("fr-FR")}.
    </p>
  );
}

export function EmptyCourseProgram({ nextModuleOpensAt }: { nextModuleOpensAt?: string }) {
  return (
    <EmptyState
      icon={<BookOpen className="h-5 w-5" />}
      title={nextModuleOpensAt ? "Le prochain module n’est pas encore ouvert" : "Le programme arrive bientôt"}
      text={
        nextModuleOpensAt
          ? "Les nouveaux contenus apparaîtront automatiquement à leur date d’ouverture."
          : "Votre formateur prépare les leçons de cette formation."
      }
    />
  );
}
