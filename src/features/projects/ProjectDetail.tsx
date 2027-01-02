"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, Github, Image as ImageIcon, Play, Target } from "lucide-react";
import { useSystemConfig, type ShowcaseProgramItem } from "@/config/system-config";
import { projectTypeLabel, projectSlug } from "@/config/system-config/project-utils";
import { Badge, Button, Container, buttonClass } from "@/shared/ui";
import { ShareRow } from "@/shared/components/ShareButtons";
import { SITE_ORIGIN } from "@/shared/routes";
import { solutionImages } from "@/features/weekly-apps";

function safeHttpsUrl(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function videoEmbedUrl(value: string): string | null {
  const safeUrl = safeHttpsUrl(value);
  if (!safeUrl) return null;
  const url = new URL(safeUrl);
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
  }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = url.pathname.match(/(?:^|\/)(\d+)(?:\/|$)/)?.[1];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  return null;
}

const PROJECT_LINKS = [
  { key: "appUrl", label: "Ouvrir l'application", Icon: ExternalLink },
  { key: "websiteUrl", label: "Voir le site web", Icon: ExternalLink },
  { key: "demoUrl", label: "Voir la démo", Icon: Play },
  { key: "githubUrl", label: "Voir sur GitHub", Icon: Github },
] as const;

export const ProjectDetail: React.FC<{ project: ShowcaseProgramItem }> = ({ project }) => {
  const config = useSystemConfig();
  const [activeImage, setActiveImage] = useState(0);
  useEffect(() => setActiveImage(0), [project.id]);

  const images = solutionImages(project);
  const videoUrl = safeHttpsUrl(project.videoUrl);
  const embedUrl = videoUrl ? videoEmbedUrl(videoUrl) : null;
  const directVideo = videoUrl && /\.(?:mp4|webm|ogg|mov)(?:$|[?#])/i.test(videoUrl) ? videoUrl : null;
  const donationUrl = `/dons?projet=${encodeURIComponent(projectSlug(project))}`;

  return (
    <Container className="py-10 lg:py-14">
      <a
        href="/projets"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-navy-900 hover:text-gold-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Tous les projets
      </a>

      <header className="max-w-4xl">
        <div className="flex flex-wrap gap-2">
          {project.type === "FAR" && <Badge tone="gold">Projet FAR</Badge>}
          <Badge tone="navy">{projectTypeLabel(project.type, config.categories.projectTypes)}</Badge>
          {project.category && <Badge tone="neutral">{project.category}</Badge>}
          {project.impactMetric && <Badge tone="gold">{project.impactMetric}</Badge>}
        </div>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight text-navy-950 sm:text-4xl">{project.title}</h1>
        {project.summary && <p className="mt-4 text-lg leading-relaxed text-ink-700">{project.summary}</p>}
      </header>

      {images.length > 0 && (
        <section className="mt-8" aria-label="Photos du projet">
          <div className="aspect-[16/9] overflow-hidden rounded-3xl bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[activeImage]}
              alt={`${project.title} — photo ${activeImage + 1}`}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-2" aria-label="Galerie photos">
              {images.map((image, index) => (
                <li key={`${image}-${index}`} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`Afficher la photo ${index + 1}`}
                    aria-pressed={activeImage === index}
                    className={`h-16 w-24 overflow-hidden rounded-xl border-2 sm:h-20 sm:w-32 ${activeImage === index ? "border-gold-500" : "border-transparent opacity-75 hover:opacity-100"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          {project.problemStatement && (
            <section>
              <h2 className="text-xl font-bold text-navy-900">Le problème</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-700">{project.problemStatement}</p>
            </section>
          )}
          {project.solutionDelivered && (
            <section>
              <h2 className="text-xl font-bold text-navy-900">La solution livrée</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-700">{project.solutionDelivered}</p>
            </section>
          )}
          {videoUrl && (
            <section>
              <h2 className="mb-3 text-xl font-bold text-navy-900">Démonstration vidéo</h2>
              {embedUrl ? (
                <div className="aspect-video overflow-hidden rounded-2xl bg-navy-950">
                  <iframe
                    src={embedUrl}
                    title={`Vidéo de démonstration — ${project.title}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              ) : directVideo ? (
                <video
                  src={directVideo}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full rounded-2xl bg-navy-950"
                />
              ) : (
                <a href={videoUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("outline")}>
                  <Play className="h-4 w-4" /> Ouvrir la vidéo de démonstration
                </a>
              )}
            </section>
          )}
          {project.technologies?.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-navy-900">Technologies</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {project.technologies.map((technology) => (
                  <li
                    key={technology}
                    className="rounded-full border border-ink-200 px-3 py-1 text-sm font-medium text-navy-900"
                  >
                    {technology}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!project.image && images.length === 0 && (
            <p className="flex items-center gap-2 text-sm text-ink-600">
              <ImageIcon className="h-4 w-4" aria-hidden="true" /> Aucune photo n'a été ajoutée pour ce projet.
            </p>
          )}
        </div>

        <aside className="h-fit space-y-3 rounded-2xl border border-ink-100 bg-white p-5 shadow-soft">
          <h2 className="font-bold text-navy-900">Liens du projet</h2>
          {PROJECT_LINKS.map(({ key, label, Icon }) => {
            const href = safeHttpsUrl(project[key]);
            if (!href) return null;
            return (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass("outline", "md", "w-full justify-start")}
              >
                <Icon className="h-4 w-4" aria-hidden="true" /> {label}
              </a>
            );
          })}
          <Button
            className="w-full"
            icon={<Target className="h-4 w-4" />}
            onClick={() => window.location.assign(donationUrl)}
          >
            Soutenir ce projet
          </Button>
          <ShareRow
            className="border-t border-ink-100 pt-3"
            url={`${SITE_ORIGIN}/projets/${encodeURIComponent(projectSlug(project))}`}
            subject={`le projet « ${project.title} »`}
            text={`Découvrez le projet ${project.title} de SEN AURA TECH :`}
          />
        </aside>
      </div>
    </Container>
  );
};
