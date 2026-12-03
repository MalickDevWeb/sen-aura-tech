/** Module « Pages légales » : déclaration pour le registre. */
import { createElement } from "react";
import { defineModule } from "@/shared/shell";
import type { LegalKind } from "./LegalPage";

const legalPage = (kind: LegalKind) => () =>
  import(".").then((m) => {
    const Page = () => createElement(m.LegalPage, { kind });
    Page.displayName = `LegalPage(${kind})`;
    return Page;
  });

export const legalModule = defineModule({
  id: "legal",
  label: "Informations légales",
  pages: [
    { tab: "mentions_legales", path: "/mentions-legales", load: legalPage("mentions_legales") },
    { tab: "confidentialite", path: "/confidentialite", load: legalPage("confidentialite") },
    { tab: "conditions_generales", path: "/conditions-generales", load: legalPage("conditions_generales") },
  ],
});
