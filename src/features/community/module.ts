/** Module « Communauté » : page « Rejoindre SEN AURA TECH » (offres, candidatures, bénévolat, partenariats). */
import { defineModule } from "@/shared/shell";

export const communityModule = defineModule({
  id: "community",
  label: "Rejoindre l'équipe",
  apiContext: "contenu",
  pages: [
    { tab: "rejoindre", path: "/rejoindre", load: () => import("./pages/JoinPage/JoinPage").then((m) => m.JoinPage) },
  ],
});
