/**
 * Référencement : titre, description et image d'aperçu (partage WhatsApp, Facebook, LinkedIn) de chaque page publique.
 * Utilisé par les pages Next.js (app/page.tsx, app/[...slug]/page.tsx) pour produire les balises <meta>.
 */
import type { Metadata } from "next";
import { TAB_PATHS, tabForPath } from "@/shared/routes";
import type { PublicProjectMetadata } from "@/features/projects";

export const SITE_URL = "https://www.senauratech.com";
const SITE_NAME = "SEN AURA TECH";
/** Image d'aperçu par défaut (partage WhatsApp, Facebook…) : bannière de marque au format 1200 × 630. */
const DEFAULT_IMAGE = "/images/pages/accueil-partage.jpg";

interface PageSeo {
  title: string;
  description: string;
  image?: string;
  /** Pages privées ou utilitaires : non indexées */
  noindex?: boolean;
}

export const PAGE_SEO: Record<string, PageSeo> = {
  home: {
    title: "SEN AURA TECH — Solutions numériques, infrastructures et formations au Sénégal",
    description:
      "Projets numériques, vidéosurveillance et solaire, conseil, Academy, professionnels vérifiés et boutique tech avec paiement Wave et Orange Money : la plateforme pour réussir votre transformation digitale au Sénégal.",
  },
  services: {
    title: "Nos services — 6 pôles d'expertise",
    description:
      "Solutions numériques, infrastructures techniques, conseil & ingénierie, Academy, Marketplace des Pros et Boutique : découvrez nos 6 pôles.",
    image: "/images/pages/banner-code.webp",
  },
  solutions_numeriques: {
    title: "Solutions numériques — sites, applications, ERP, IA",
    description:
      "Sites web, applications mobiles, ERP / CRM, agents IA et cloud, avec paiement Wave et Orange Money intégré. Devis gratuit et simulateur de budget.",
    image: "/images/pages/solutions.webp",
  },
  infrastructures_techniques: {
    title: "Infrastructures — vidéosurveillance, réseaux, solaire",
    description:
      "Vidéosurveillance, réseaux et fibre, contrôle d'accès et énergie solaire : étude, installation et maintenance au Sénégal.",
    image: "/images/pages/infrastructures.webp",
  },
  conseil: {
    title: "Conseil & ingénierie — audit, transformation digitale",
    description:
      "Audit de sécurité, transformation digitale, cahier des charges et gestion de projet pour PME, startups et administrations.",
    image: "/images/pages/conseil-partage.webp",
  },
  academy: {
    title: "SEN AURA Academy — formations et certifications",
    description: "Formations pratiques, bootcamps et certificats au numéro unique vérifiable en ligne.",
    image: "/images/pages/academy-partage.webp",
  },
  marketplace: {
    title: "Marketplace des Pros — professionnels vérifiés",
    description: "Trouvez et réservez un électricien, un technicien ou un développeur vérifié près de chez vous.",
    image: "/images/pages/marketplace-partage.jpg",
  },
  boutique: {
    title: "Boutique — matériel informatique, caméras, solaire",
    description:
      "Matériel tech vendu par SEN AURA TECH et des boutiques partenaires, paiement Wave et Orange Money, suivi de commande.",
    image: "/images/pages/boutique-partage.jpg",
  },
  vendre: {
    title: "Ouvrir ma boutique — vendez en ligne, 30 jours gratuits",
    description:
      "Créez votre boutique sur SEN AURA TECH : vos produits visibles dans tout le Sénégal, commandes et paiements Wave ou Orange Money. 30 jours gratuits, sans engagement.",
    image: "/images/pages/boutique-partage.jpg",
  },
  a_propos: {
    title: "À propos — qui sommes-nous",
    description: "Une entreprise technologique sénégalaise : mission, vision, approche, valeurs et équipe fondatrice.",
  },
  ecosystem: {
    title: "Partenaires & écosystème",
    description:
      "Devenez partenaire de SEN AURA TECH, découvrez l'équipe fondatrice et vérifiez un partenaire officiel.",
    image: "/images/pages/banner-network.webp",
  },
  rejoindre: {
    title: "Nous rejoindre — offres d'emploi, stages, bénévolat",
    description:
      "Offres d'emploi, de stage, missions freelance et bénévolat chez SEN AURA TECH ; candidature spontanée, partenariat et programme ambassadeurs.",
    image: "/images/pages/rejoindre-equipe.webp",
  },
  cofondateur: {
    title: "Notre équipe — cofondateurs",
    description: "Les cofondateurs de SEN AURA TECH : parcours, domaines d'expertise et vision.",
  },
  ambassadeur: {
    title: "Programme Ambassadeurs — recommandez, gagnez des commissions",
    description:
      "Devenez ambassadeur SEN AURA TECH, recommandez nos solutions avec votre QR code et vérifiez un ambassadeur officiel.",
    image: "/images/pages/ambassadeurs-partage.jpg",
  },
  une_semaine_une_solution: {
    title: "1 Semaine = 1 Application",
    description: "Chaque semaine, une solution numérique livrée et opérationnelle par SEN AURA TECH.",
  },
  projects: {
    title: "Nos projets & réalisations — SEN AURA TECH",
    description: "Découvrez les projets FAR, applications, formations et réalisations de SEN AURA TECH au Sénégal.",
    image: "/images/pages/banner-code.webp",
  },
  donations: {
    title: "Faire un don — SEN AURA TECH",
    description:
      "Soutenez les projets de SEN AURA TECH et contribuez à financer des solutions utiles et transparentes.",
    image: "/images/pages/banner-code.webp",
  },
  contact: {
    title: "Contact — parlons de votre projet",
    description: "Contactez SEN AURA TECH par WhatsApp, téléphone ou e-mail pour votre projet.",
  },
  mentions_legales: { title: "Mentions légales", description: "Mentions légales du site SEN AURA TECH." },
  confidentialite: {
    title: "Politique de confidentialité",
    description: "Comment SEN AURA TECH collecte, utilise et protège vos données personnelles.",
  },
  conditions_generales: {
    title: "Conditions générales",
    description: "Conditions générales d'utilisation et de vente de la plateforme SEN AURA TECH.",
  },
  dashboard: { title: "Mon espace", description: "Espace connecté SEN AURA TECH.", noindex: true },
  paiement_retour: {
    title: "Suivi du paiement",
    description: "Confirmation de votre paiement Wave ou Orange Money.",
    noindex: true,
  },
  verification_facture: {
    title: "Vérifier une facture",
    description: "Vérifiez l'authenticité d'une facture SEN AURA TECH à partir de son numéro ou de son QR code.",
    noindex: true,
  },
};

/** Balises <meta> d'une page (titre, description, Open Graph, Twitter, URL canonique). */
export function metadataForTab(tab: string): Metadata {
  const seo = PAGE_SEO[tab] ?? PAGE_SEO.home;
  const path = TAB_PATHS[tab] ?? "/";
  const image = seo.image ?? DEFAULT_IMAGE;
  return {
    title: tab === "home" ? { absolute: seo.title } : seo.title,
    description: seo.description,
    alternates: { canonical: path },
    manifest: "/manifest.webmanifest",
    icons: {
      icon: "/favicon.ico",
      apple: "/apple-touch-icon.png",
    },
    robots: seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      locale: "fr_SN",
      siteName: SITE_NAME,
      url: path,
      title: seo.title,
      description: seo.description,
      images: [{ url: image, alt: seo.title }],
    },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description, images: [image] },
  };
}

/** Métadonnées d'un chemin (« academy » → page Academy) ; page inconnue : non indexée. */
export function metadataForSlug(slug: string[] = []): Metadata {
  const tab = tabForPath(`/${slug.join("/")}`);
  return tab ? metadataForTab(tab) : { title: "Page introuvable", robots: { index: false, follow: false } };
}

export function metadataForProject(project: PublicProjectMetadata): Metadata {
  const title = `${project.title} — Projet SEN AURA TECH`;
  const description = project.description.slice(0, 300);
  let image = new URL(DEFAULT_IMAGE, SITE_URL).toString();
  if (project.image) {
    try {
      const candidate = new URL(project.image, SITE_URL);
      if (candidate.protocol === "https:") image = candidate.toString();
    } catch {
      image = new URL(DEFAULT_IMAGE, SITE_URL).toString();
    }
  }
  const canonical = `/projets/${encodeURIComponent(project.slug)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "fr_SN",
      siteName: SITE_NAME,
      url: `${SITE_URL}${canonical}`,
      title,
      description,
      images: [{ url: image, alt: project.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
