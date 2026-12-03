/** Module « À propos » : déclaration pour le registre. */
import { defineModule } from "@/shared/shell";

export const aboutModule = defineModule({
  id: "about",
  label: "À propos",
  apiContext: "contenu",
  pages: [{ tab: "a_propos", path: "/a-propos", load: () => import(".").then((m) => m.AboutPage) }],
});
