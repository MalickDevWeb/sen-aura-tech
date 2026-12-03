/** Module « Contact » : déclaration pour le registre. */
import { defineModule } from "@/shared/shell";

export const contactModule = defineModule({
  id: "contact",
  label: "Contact",
  apiContext: "support",
  pages: [{ tab: "contact", path: "/contact", load: () => import(".").then((m) => m.ContactPage) }],
});
