"use client";

import React, { useMemo } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import { isPublicProject, sortProjectsByPriority } from "@/config/system-config/project-utils";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { CourseThumb, normalizeCourse, useAcademyCourses } from "@/features/academy";
import { ProjectCard } from "@/features/projects";
import { Badge, Container, SectionHeading, buttonClass, cardClass } from "@/shared/ui";

export const HomeHighlights: React.FC = () => {
  const config = useSystemConfig();
  const { courses } = useAcademyCourses();
  const projects = useMemo(() => {
    if (!isModuleOn(config, "projects")) return [];
    const publicProjects = sortProjectsByPriority(
      (config.homeShowcase?.weeklySolutions?.items ?? []).filter(isPublicProject),
    );
    const featured = publicProjects.filter((project) => project.featured === true);
    return (featured.length ? featured : publicProjects).slice(0, 6);
  }, [config.homeShowcase?.weeklySolutions?.items, config.modules.projects]);
  const freeCourses = useMemo(
    () =>
      courses
        .map(normalizeCourse)
        .filter((course) => course !== null && course.priceFCFA <= 0)
        .slice(0, 4),
    [courses],
  );

  if (projects.length === 0 && freeCourses.length === 0) return null;

  return (
    <Container className="space-y-12 py-12 lg:space-y-16 lg:py-16">
      {projects.length > 0 && (
        <section aria-labelledby="home-projects-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              align="left"
              title={<span id="home-projects-heading">Nos projets & réalisations</span>}
              subtitle="Des solutions conçues pour répondre aux besoins du terrain."
            />
            <a href="/projets" className={buttonClass("outline", "sm")}>
              Tous les projets <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((project) => (
              <li key={project.id}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {freeCourses.length > 0 && (
        <section aria-labelledby="home-free-courses-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              align="left"
              title={<span id="home-free-courses-heading">Formations gratuites</span>}
              subtitle="Apprenez à votre rythme avec les formations accessibles gratuitement."
            />
            <a href="/academy?prix=gratuit" className={buttonClass("outline", "sm")}>
              Toutes les formations gratuites <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {freeCourses.map((course) => (
              <li key={course.id}>
                <a
                  href="/academy?prix=gratuit"
                  className={`${cardClass} group block h-full overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-raised`}
                >
                  <div className="relative aspect-[16/10] bg-navy-50">
                    <CourseThumb src={course.thumbnail} alt="" className="h-full w-full object-cover" />
                    <Badge tone="success" className="absolute right-2 top-2">
                      GRATUIT
                    </Badge>
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-semibold text-ink-500">{course.category}</p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-navy-900 group-hover:text-gold-700">
                      {course.title}
                    </h3>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-900">
                      Découvrir <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Container>
  );
};
