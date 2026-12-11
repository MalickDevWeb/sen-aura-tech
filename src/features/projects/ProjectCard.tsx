import React from "react";
import { ArrowRight, TrendingUp } from "lucide-react";
import { useSystemConfig, type ShowcaseProgramItem } from "@/config/system-config";
import { projectTypeLabel, projectSlug } from "@/config/system-config/project-utils";
import { Badge, cardClass } from "@/shared/ui";

export const ProjectCard: React.FC<{ project: ShowcaseProgramItem }> = ({ project }) => {
  const config = useSystemConfig();
  return (
    <article
      className={`${cardClass} group flex h-full flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-raised`}
    >
      <a href={`/projets/${projectSlug(project)}`} className="flex h-full flex-col">
        <div className="relative aspect-[16/9] bg-navy-900">
          {project.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.image} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-gold-500">SEN AURA TECH</span>
          )}
          {project.type === "FAR" && (
            <span className="absolute left-3 top-3 rounded-full bg-gold-500 px-3 py-1 text-[12px] font-bold text-navy-950">
              Projet FAR
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap gap-2">
            <Badge tone={project.type === "FAR" ? "gold" : "neutral"}>
              {projectTypeLabel(project.type, config.categories.projectTypes)}
            </Badge>
            {project.category && <Badge tone="neutral">{project.category}</Badge>}
          </div>
          <h3 className="mt-3 text-[16.5px] font-bold leading-snug text-navy-900">{project.title}</h3>
          <p className="mt-1.5 line-clamp-3 flex-1 text-[13.5px] leading-relaxed text-ink-600">
            {project.summary || project.problemStatement || project.solutionDelivered}
          </p>
          {project.impactMetric && (
            <p className="mt-4 flex items-center gap-1.5 border-t border-ink-100 pt-4 text-[12.5px] font-semibold text-navy-900">
              <TrendingUp className="h-4 w-4 text-gold-600" aria-hidden="true" />
              {project.impactMetric}
            </p>
          )}
          <span className="mt-4 inline-flex items-center gap-1.5 self-start text-[14px] font-semibold text-navy-900 group-hover:text-gold-700">
            Découvrir le projet <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </a>
    </article>
  );
};
