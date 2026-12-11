"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { FolderOpen, Search } from "lucide-react";
import {
  hydrateSystemConfigFromServer,
  useSystemConfig,
  type ShowcaseProgramItem,
} from "@/config/system-config";
import {
  isPublicProject,
  projectTypeLabel,
  projectSlugMatches,
  sortProjectsByPriority,
} from "@/config/system-config/project-utils";
import { Button, Chips, Container, EmptyState, PageHero, SectionHeading } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { ProjectCard } from "./ProjectCard";
import { ProjectDetail } from "./ProjectDetail";
import { PageLoadingFallback } from "@/app/App/PageLoadingFallback";

const ALL = "__all";

export const ProjectsPage: React.FC<{ initialProject?: ShowcaseProgramItem }> = ({ initialProject }) => {
  const config = useSystemConfig();
  const [hydrating, setHydrating] = useState(!initialProject);
  const pathname = usePathname() ?? "";
  const siteNav = useSiteNav();
  const slug = pathname.split("/").filter(Boolean)[1];
  const projects = useMemo(
    () => sortProjectsByPriority((config.homeShowcase?.weeklySolutions?.items ?? []).filter(isPublicProject)),
    [config.homeShowcase?.weeklySolutions?.items],
  );
  const project = slug
    ? projects.find((candidate) => projectSlugMatches(candidate, slug)) ||
      (initialProject && projectSlugMatches(initialProject, slug) ? initialProject : null)
    : null;
  const [query, setQuery] = useState("");
  const [type, setType] = useState(ALL);

  useEffect(() => {
    if (initialProject) return;
    let active = true;
    setHydrating(true);
    void hydrateSystemConfigFromServer().finally(() => {
      if (active) setHydrating(false);
    });
    return () => {
      active = false;
    };
  }, [initialProject]);

  const filters = useMemo(() => {
    const types = Array.from(new Set(projects.map((item) => item.type ?? "APPLICATION")));
    return [
      { id: ALL, label: `Tous les projets (${projects.length})` },
      ...types.map((value) => ({
        id: value,
        label: `${projectTypeLabel(value, config.categories.projectTypes)} (${projects.filter((item) => (item.type ?? "APPLICATION") === value).length})`,
      })),
    ];
  }, [projects, config.categories.projectTypes]);

  const visible = projects.filter((item) => {
    const matchesType = type === ALL || (item.type ?? "APPLICATION") === type;
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");
    const searchText = [
      item.title,
      item.summary,
      item.category,
      item.problemStatement,
      item.solutionDelivered,
      ...(item.technologies ?? []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase("fr");
    return matchesType && (!normalizedQuery || searchText.includes(normalizedQuery));
  });

  if (slug) {
    if (!project && hydrating) {
      return <PageLoadingFallback />;
    }
    if (!project) {
      return (
        <Container className="py-16">
          <EmptyState
            icon={<FolderOpen className="h-6 w-6" />}
            title="Projet introuvable"
            text="Ce projet n'existe pas ou n'est plus publié."
            action={<Button onClick={() => window.location.assign("/projets")}>Voir tous les projets</Button>}
          />
        </Container>
      );
    }
    return <ProjectDetail project={project} />;
  }

  return (
    <>
      <PageHero
        title="Nos projets & réalisations"
        subtitle="Découvrez les projets menés par SEN AURA TECH, les solutions livrées et leur impact."
        image="/images/pages/banner-code.webp"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Projets" }]}
        onNavigate={siteNav.navigate}
      />
      <Container className="space-y-8 py-12 lg:py-16">
        <section aria-labelledby="projects-heading">
          <SectionHeading
            align="left"
            title={<span id="projects-heading">Tous les projets</span>}
            subtitle="Les projets FAR sont affichés en premier. Recherchez un projet ou filtrez par type."
          />
          {projects.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={<FolderOpen className="h-6 w-6" />}
                title="Les projets arrivent bientôt"
                text="Les réalisations publiées par l'équipe seront présentées ici."
              />
            </div>
          ) : (
            <>
              <label className="mt-6 flex max-w-xl items-center gap-3 rounded-xl border border-ink-200 bg-white px-4 py-3 focus-within:border-gold-500">
                <Search className="h-4 w-4 shrink-0 text-ink-500" aria-hidden="true" />
                <span className="sr-only">Rechercher un projet</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Rechercher par nom, catégorie ou technologie…"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </label>
              {filters.length > 2 && <Chips items={filters} value={type} onChange={setType} className="mt-5" />}
              {visible.length > 0 ? (
                <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {visible.map((item: ShowcaseProgramItem) => (
                    <li key={item.id}>
                      <ProjectCard project={item} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-6">
                  <EmptyState
                    icon={<Search className="h-6 w-6" />}
                    title="Aucun résultat"
                    text="Essayez un autre mot-clé ou un autre type de projet."
                    action={
                      <Button
                        variant="outline"
                        onClick={() => {
                          setQuery("");
                          setType(ALL);
                        }}
                      >
                        Effacer les filtres
                      </Button>
                    }
                  />
                </div>
              )}
            </>
          )}
        </section>
      </Container>
    </>
  );
};
