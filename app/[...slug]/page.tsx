import type { Metadata } from "next";
import { notFound } from "next/navigation";
import App from "@/app/App";
import { metadataForSlug } from "@/app/router/seo";
import { PUBLIC_PATH_SLUGS, tabForPath } from "@/shared/routes";

/**
 * Pages publiques à adresse propre (/services, /academy, /ambassadeurs…) : la même application (App) que l'accueil,
 * qui choisit la vue selon le chemin. Chaque page a son titre, sa description et son image d'aperçu.
 * Une adresse inconnue répond 404 (app/not-found.tsx affiche la page « introuvable » de l'application).
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return PUBLIC_PATH_SLUGS.map((slug) => ({ slug: slug.split("/") }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  return metadataForSlug(slug);
}

export default async function PublicPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await params;
  const tab = tabForPath(`/${slug.join("/")}`);
  if (!tab) notFound();
  return <App initialTab={tab} />;
}
