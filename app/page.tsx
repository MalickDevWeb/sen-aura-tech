import App from "@/app/App";
import { metadataForTab } from "@/app/router/seo";

/** Accueil (/). Les autres pages publiques passent par app/[...slug]/page.tsx : même application, adresse et métadonnées propres. */
export const metadata = metadataForTab("home");

export default function HomePage() {
  return <App />;
}
