/** Module « Academy » : déclaration pour le registre. */
import { defineModule, withSiteNav } from "@/shared/shell";

export const academyModule = defineModule({
  id: "academy",
  label: "Academy",
  toggle: "academy",
  apiContext: "academy",
  pages: [
    {
      tab: "academy",
      path: "/academy",
      load: () => import(".").then((m) => withSiteNav(m.AcademyView, (nav) => ({ currency: nav.currency }))),
    },
  ],
});
