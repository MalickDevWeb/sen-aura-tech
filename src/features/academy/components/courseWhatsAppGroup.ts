import type { AcademyCourseWhatsAppGroup } from "@/config/system-config";

export function courseWhatsAppGroupUrlFor(
  courseId: string,
  groups: readonly AcademyCourseWhatsAppGroup[],
): string | undefined {
  return httpsWhatsAppGroupUrl(groups.find((group) => group.courseId === courseId)?.whatsappGroupUrl);
}

export function httpsWhatsAppGroupUrl(value?: string): string | undefined {
  const url = value?.trim();
  if (!url) return undefined;

  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}
