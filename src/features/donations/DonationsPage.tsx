"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { formatCurrency } from "@/config/constants";
import { isPublicProject, projectSlug, sortProjectsByPriority } from "@/config/system-config/project-utils";
import { paymentsApi } from "@/services/api/endpoints/payments";
import type { DonationStatsDTO } from "@/services/api/contract/domains/payments.schemas";
import { Container, Notice, PageHero, SectionHeading } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { DonationForm } from "./DonationForm";

export const DonationsPage: React.FC = () => {
  const config = useSystemConfig();
  const nav = useSiteNav();
  const projects = useMemo(
    () => sortProjectsByPriority((config.homeShowcase?.weeklySolutions?.items ?? []).filter(isPublicProject)),
    [config.homeShowcase?.weeklySolutions?.items],
  );
  const [selectedProject, setSelectedProject] = useState("");
  const [stats, setStats] = useState<DonationStatsDTO | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("projet");
    if (slug && projects.some((project) => projectSlug(project) === slug)) setSelectedProject(slug);
  }, [projects]);

  useEffect(() => {
    let active = true;
    void paymentsApi.donationStats().then((result) => {
      if (!active) return;
      if (result.ok && result.data) setStats(result.data);
      else setStatsError(result.error || "Les totaux des dons ne sont pas disponibles.");
    });
    return () => {
      active = false;
    };
  }, []);

  const project = projects.find((item) => projectSlug(item) === selectedProject);
  const projectCollected = stats?.projects.find((item) => item.projectSlug === selectedProject)?.totalFCFA ?? 0;
  const goal = project ? (project.donationGoalFCFA ?? 0) : config.donations.goalFCFA;
  const collected = project ? projectCollected : (stats?.totalFCFA ?? 0);
  const progress = goal > 0 ? Math.min(100, Math.round((collected / goal) * 100)) : 0;

  return (
    <>
      <PageHero
        title={config.donations.title || "Soutenir nos projets"}
        subtitle={config.donations.description}
        image="/images/pages/banner-code.webp"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Dons" }]}
        onNavigate={nav.navigate}
      />
      <Container className="space-y-10 py-12 lg:py-16">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <SectionHeading
              align="left"
              title="Votre soutien fait avancer des projets utiles"
              subtitle={config.donations.useOfFunds}
            />
            {statsError && (
              <Notice tone="warning" className="mt-5">
                {statsError}
              </Notice>
            )}
            <DonationForm projects={projects} selectedProject={selectedProject} onProjectChange={setSelectedProject} />
          </div>
          <aside className="h-fit rounded-2xl border border-ink-100 bg-white p-6 shadow-soft">
            <h2 className="font-bold text-navy-900">{project ? project.title : "Collecte générale"}</h2>
            <p className="mt-2 text-sm text-ink-600">
              {stats ? (
                `${formatCurrency(collected)} collectés`
              ) : (
                <>
                  <Loader2 className="mr-1 inline h-4 w-4 animate-spin" aria-hidden="true" /> Chargement des totaux…
                </>
              )}
            </p>
            {goal > 0 && (
              <>
                <div
                  className="mt-4 h-3 overflow-hidden rounded-full bg-ink-100"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full rounded-full bg-gold-500" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-2 text-xs text-ink-600">
                  Objectif : {formatCurrency(goal)} · {progress}%
                </p>
              </>
            )}
            {projects.length > 0 && isModuleOn(config, "projects") && (
              <a href="/projets" className="mt-5 inline-flex text-sm font-semibold text-navy-900 underline">
                Découvrir les projets soutenus
              </a>
            )}
          </aside>
        </section>
      </Container>
    </>
  );
};
