import { useSystemConfig } from "@/config/system-config";

/* ---------------- Informations SEN AURA TECH (réglages) ---------------- */

/** Prestataire : réglages de l'administration (Informations légales, Contacts). Rien d'inventé : vide = non affiché. */
export function useDocumentCompany() {
  const c = useSystemConfig();
  const name = [c.legal?.companyName || c.branding?.name || "SEN AURA TECH", c.legal?.legalForm]
    .filter(Boolean)
    .join(" ");
  const phone = c.contacts?.phone || c.contacts?.whatsapp || "";
  const address = c.legal?.headOffice || c.contacts?.address || "Sénégal";
  const legal = [c.legal?.ninea && `NINEA : ${c.legal.ninea}`, c.legal?.rccm && `RCCM : ${c.legal.rccm}`]
    .filter(Boolean)
    .join(" · ");
  return {
    name,
    phone,
    email: c.contacts?.email || "",
    address,
    website: "www.senauratech.com",
    /** Ligne de pied gauche : « SEN AURA TECH | Solutions numériques & ingénierie logicielle » */
    footerLeft: `${name}  |  Solutions numériques & ingénierie logicielle`,
    /** Pied droit : identifiants légaux s'ils sont renseignés, sinon « Document professionnel » */
    footerRight: legal || "Document professionnel",
  };
}
