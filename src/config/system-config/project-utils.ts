import type { ShowcaseProgramItem } from "./types-showcase";

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  FAR: "Projet FAR",
  APPLICATION: "Application",
  FORMATION: "Formation",
  EDUCATION: "Éducation",
  AUTRE: "Autre",
};

export function projectTypeLabel(
  type: ShowcaseProgramItem["type"],
  categories: readonly { id: string; label: string }[],
): string {
  const value = type ?? "APPLICATION";
  return categories.find((category) => category.id === value)?.label ?? PROJECT_TYPE_LABELS[value] ?? value;
}

export function slugifyProjectName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function projectSlug(project: ShowcaseProgramItem): string {
  return project.slug?.trim() || slugifyProjectName(project.title) || slugifyProjectName(project.id);
}

export function projectSlugMatches(project: ShowcaseProgramItem, requestedSlug: string): boolean {
  let decoded = requestedSlug;
  try {
    decoded = decodeURIComponent(requestedSlug);
  } catch {}
  return slugifyProjectName(projectSlug(project)) === slugifyProjectName(decoded);
}

export function uniqueProjectSlug(project: ShowcaseProgramItem, projects: ShowcaseProgramItem[]): string {
  const base = slugifyProjectName(project.slug?.trim() || project.title) || "projet";
  const existing = new Set(
    projects.filter((candidate) => candidate.id !== project.id).map((candidate) => projectSlug(candidate)),
  );
  let candidate = base;
  let suffix = 2;
  while (existing.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function isPublicProject(project: ShowcaseProgramItem): boolean {
  return project.active !== false && project.isPublished !== false;
}

export function sortProjectsByPriority(projects: ShowcaseProgramItem[]): ShowcaseProgramItem[] {
  return [...projects].sort((a, b) => {
    const farPriority = Number(b.type === "FAR") - Number(a.type === "FAR");
    if (farPriority !== 0) return farPriority;
    const featuredPriority = Number(b.featured === true) - Number(a.featured === true);
    if (featuredPriority !== 0) return featuredPriority;
    return (b.weekNumber ?? 0) - (a.weekNumber ?? 0);
  });
}
