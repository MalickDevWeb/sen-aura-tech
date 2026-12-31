/** Brouillon local du programme (modules → leçons → ressources), icônes par type de leçon et déplacement dans une liste. */
import type React from "react";
import { FileText, Link2, PlayCircle, Type } from "lucide-react";
import type { LessonType } from "@/domains/academy";
import type { CourseModuleDTO, LessonDTO, LessonResourceDTO } from "@/services/api/contract/domains/classroom";
import { toLocalInput } from "../../utils";

export type DraftResource = LessonResourceDTO & { key: string };
export type DraftLesson = Omit<LessonDTO, "resources"> & { key: string; resources: DraftResource[] };
export type DraftModule = {
  key: string;
  id: string;
  title: string;
  description: string;
  objectives: string;
  prerequisites: string;
  imageUrl: string;
  level?: CourseModuleDTO["level"];
  published: boolean;
  opensAt: string;
  lessons: DraftLesson[];
};

export const toDraft = (modules: CourseModuleDTO[]): DraftModule[] =>
  modules.map((m) => ({
    key: m.id,
    id: m.id,
    title: m.title,
    description: m.description || "",
    objectives: m.objectives || "",
    prerequisites: m.prerequisites || "",
    imageUrl: m.imageUrl || "",
    level: m.level,
    published: m.published ?? true,
    opensAt: toLocalInput(m.opensAt),
    lessons: m.lessons.map((l) => ({ ...l, key: l.id, resources: l.resources.map((r) => ({ ...r, key: r.id })) })),
  }));

export const LESSON_ICONS: Record<LessonType, React.ComponentType<{ className?: string }>> = {
  VIDEO: PlayCircle,
  TEXTE: Type,
  PDF: FileText,
  LIEN: Link2,
};

export function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
