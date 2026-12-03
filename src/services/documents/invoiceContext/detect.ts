/** Contexte documentaire : détection du contexte d'un document et choix de sa définition. */
import { academyContext, boutiqueContext, marketplaceContext } from "./commerceContexts";
import { conseilContext, infrastructuresContext, solutionsContext } from "./servicesContexts";
import type { DocumentContextConfig, DocumentContextType } from "./types";

export function detectDocumentContext(invoice?: {
  documentType?: DocumentContextType | string;
  invoiceNumber?: string;
  transactionRef?: string;
  notes?: string;
  items?: Array<{ description?: string; name?: string; quantity?: number; unitPriceFCFA?: number }>;
}): DocumentContextConfig {
  let type: DocumentContextType = "SOLUTIONS_NUMERIQUES";

  if (invoice?.documentType && isValidContextType(invoice.documentType)) {
    type = invoice.documentType as DocumentContextType;
  } else {
    const textCorpus = [
      invoice?.invoiceNumber || "",
      invoice?.transactionRef || "",
      invoice?.notes || "",
      ...(invoice?.items || []).map((it) => `${it.description || ""} ${it.name || ""}`),
    ]
      .join(" ")
      .toLowerCase();

    // 1. Boutique / E-Commerce / Matériel
    if (
      textCorpus.includes("cmd-") ||
      textCorpus.includes("boutique") ||
      textCorpus.includes("produit") ||
      textCorpus.includes("macbook") ||
      textCorpus.includes("apple") ||
      textCorpus.includes("iphone") ||
      textCorpus.includes("samsung") ||
      textCorpus.includes("dell") ||
      textCorpus.includes("hp") ||
      textCorpus.includes("lenovo") ||
      textCorpus.includes("ordinateur") ||
      textCorpus.includes("laptop") ||
      textCorpus.includes("pc ") ||
      textCorpus.includes("clavier") ||
      textCorpus.includes("souris") ||
      textCorpus.includes("routeur") ||
      textCorpus.includes("switch") ||
      textCorpus.includes("disque") ||
      textCorpus.includes("ssd") ||
      textCorpus.includes("ram") ||
      textCorpus.includes("onduleur") ||
      textCorpus.includes("batterie") ||
      textCorpus.includes("panneau") ||
      textCorpus.includes("camera") ||
      textCorpus.includes("caméra") ||
      textCorpus.includes("accessoire") ||
      textCorpus.includes("achat matériel") ||
      textCorpus.includes("vendeur")
    ) {
      type = "BOUTIQUE";
    }
    // 2. Academy / Formations
    else if (
      textCorpus.includes("crs-") ||
      textCorpus.includes("enr-") ||
      textCorpus.includes("formation") ||
      textCorpus.includes("academy") ||
      textCorpus.includes("bootcamp") ||
      textCorpus.includes("cours") ||
      textCorpus.includes("apprenant") ||
      textCorpus.includes("certificat") ||
      textCorpus.includes("masterclass") ||
      textCorpus.includes("cursus") ||
      textCorpus.includes("formateur") ||
      textCorpus.includes("étudiant")
    ) {
      type = "ACADEMY";
    }
    // 3. Marketplace / Pros / Interventions
    else if (
      textCorpus.includes("sat-res-") ||
      textCorpus.includes("pro-") ||
      textCorpus.includes("intervention") ||
      textCorpus.includes("plomberie") ||
      textCorpus.includes("plombier") ||
      textCorpus.includes("électricien") ||
      textCorpus.includes("electricien") ||
      textCorpus.includes("serrurier") ||
      textCorpus.includes("artisan") ||
      textCorpus.includes("technicien") ||
      textCorpus.includes("dépannage") ||
      textCorpus.includes("réparation") ||
      textCorpus.includes("marketplace")
    ) {
      type = "MARKETPLACE";
    }
    // 4. Infrastructures Techniques
    else if (
      textCorpus.includes("fibre optique") ||
      textCorpus.includes("cctv") ||
      textCorpus.includes("vidéosurveillance") ||
      textCorpus.includes("domotique") ||
      textCorpus.includes("câblage") ||
      textCorpus.includes("pose solaire") ||
      textCorpus.includes("centrale solaire") ||
      textCorpus.includes("infrastructure technique")
    ) {
      type = "INFRASTRUCTURES_TECHNIQUES";
    }
    // 5. Conseil & Audit
    else if (
      textCorpus.includes("audit") ||
      textCorpus.includes("conseil") ||
      textCorpus.includes("transformation digitale") ||
      textCorpus.includes("cahier des charges") ||
      textCorpus.includes("stratégie")
    ) {
      type = "CONSEIL";
    } else {
      type = "SOLUTIONS_NUMERIQUES";
    }
  }

  return getContextDefinition(type);
}

function isValidContextType(type: string): type is DocumentContextType {
  return [
    "BOUTIQUE",
    "ACADEMY",
    "MARKETPLACE",
    "INFRASTRUCTURES_TECHNIQUES",
    "CONSEIL",
    "SOLUTIONS_NUMERIQUES",
  ].includes(type);
}

function getContextDefinition(type: DocumentContextType): DocumentContextConfig {
  switch (type) {
    case "BOUTIQUE":
      return boutiqueContext();

    case "ACADEMY":
      return academyContext();

    case "MARKETPLACE":
      return marketplaceContext();

    case "INFRASTRUCTURES_TECHNIQUES":
      return infrastructuresContext();

    case "CONSEIL":
      return conseilContext();

    case "SOLUTIONS_NUMERIQUES":
    default:
      return solutionsContext();
  }
}
