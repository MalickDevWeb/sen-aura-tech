import type { AcademyCourseWhatsAppGroup } from "@/config/system-config";

export function courseWhatsAppGroupUrlFor(
  courseId: string,
  groups: readonly AcademyCourseWhatsAppGroup[],
): string | undefined {
  const url = groups.find((group) => group.courseId === courseId)?.whatsappGroupUrl.trim();
  if (!url) return undefined;

  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}
