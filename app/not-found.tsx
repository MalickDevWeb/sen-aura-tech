import type { Metadata } from "next";
import App from "@/app/App";

/** Adresse inconnue : vrai code 404 (moteurs de recherche) et page « introuvable » de l'application. */
export const metadata: Metadata = { title: "Page introuvable", robots: { index: false, follow: false } };

export default function NotFound() {
  return <App initialTab="404" />;
}
