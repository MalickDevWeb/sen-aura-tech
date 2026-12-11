import type { Metadata } from "next";
import { notFound } from "next/navigation";
import App from "@/app/App";
import { metadataForProject } from "@/app/router/seo";
import { getPublicProject } from "@/features/projects/server";

interface ProjectRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  return project
    ? metadataForProject(project)
    : { title: "Projet introuvable", robots: { index: false, follow: false } };
}

export default async function ProjectRoute({ params }: ProjectRouteProps) {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  if (!project) notFound();
  return <App initialTab="projects" initialProject={project.project} />;
}
