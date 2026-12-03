/** Brochure caméras solaires. */
import jsPDF from "jspdf";

/**
 * Generates an ultra-detailed Commercial Brochure PDF for 4K Surveillance and Hybrid Solar.
 */
export function generateSolarSecurityBrochurePDF(fileName = "brochure-cameras-solaire-sen-aura-tech.pdf"): boolean {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;

    // Header
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pageWidth, 35, "F");

    pdf.setTextColor(245, 158, 11);
    pdf.setFontSize(18);
    pdf.setFont("helvetica", "bold");
    pdf.text("SEN AURA TECH SÉNÉGAL", 15, 16);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    pdf.text("BROCHURE COMMERCIALE & TECHNIQUE : SOLAIRE & VIDÉOSURVEILLANCE IA", 15, 25);

    let y = 46;

    // Section 1
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(14);
    pdf.setFont("helvetica", "bold");
    pdf.text("1. GAMME ÉNERGIE SOLAIRE HYBRIDE (ZÉRO COUPURE SENELEC)", 15, y);
    y += 8;

    pdf.setFillColor(254, 243, 199);
    pdf.roundedRect(15, y, 180, 50, 2, 2, "F");
    pdf.setTextColor(180, 83, 9);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text("KIT SOLAIRE HYBRIDE 5.5KVA & 10KVA PURE SINE", 20, y + 8);

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text("• Onduleur nouvelle génération avec double tracker MPPT haute efficacité.", 20, y + 16);
    pdf.text("• Batteries Lithium Fer Phosphate (LiFePO4) garanties 6000 cycles (>10 ans).", 20, y + 23);
    pdf.text("• Bascule instantanée en 10ms en cas de coupure du réseau public (aucune extinction).", 20, y + 30);
    pdf.text("• Application mobile de monitoring en temps réel de votre production et consommation.", 20, y + 37);
    pdf.text("• Prix indicatif : Dès 1 200 000 FCFA clés en main (matériel + pose certifiée).", 20, y + 44);

    y += 58;

    // Section 2
    pdf.setTextColor(15, 23, 42);
    pdf.setFontSize(14);
    pdf.setFont("helvetica", "bold");
    pdf.text("2. GAMME VIDÉOSURVEILLANCE 4K & DÉTECTION INTELLIGENTE", 15, y);
    y += 8;

    pdf.setFillColor(240, 249, 255);
    pdf.roundedRect(15, y, 180, 50, 2, 2, "F");
    pdf.setTextColor(3, 105, 161);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text("PACKS CAMÉRAS DAHUA / HIKVISION 4K SMART COLOR", 20, y + 8);

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    pdf.text("• Vision nocturne haute définition en couleurs 24h/24 (Technologie Full-Color).", 20, y + 16);
    pdf.text("• Détection de formes humaines et véhicules par IA (élimination des fausses alertes).", 20, y + 23);
    pdf.text("• Sirène intégrée et projecteur dissuasif en cas de franchissement de périmètre.", 20, y + 30);
    pdf.text("• Enregistreur NVR sécurisé avec disque dur haute endurance pour 30 jours d'historique.", 20, y + 37);
    pdf.text("• Prix indicatif : Dès 295 000 FCFA avec installation et paramétrage smartphone.", 20, y + 44);

    y += 60;

    // Section 3: Engagement & Garantie
    pdf.setFillColor(15, 23, 42);
    pdf.roundedRect(15, y, 180, 48, 3, 3, "F");

    pdf.setTextColor(245, 158, 11);
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text("ENGAGEMENTS SEN AURA TECH :", 22, y + 10);

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(255, 255, 255);
    pdf.text("✔ Garantie constructeur 2 à 10 ans sur tous nos équipements.", 22, y + 19);
    pdf.text("✔ Visite technique préalable et devis dimensionné sous 24h ouvrées.", 22, y + 27);
    pdf.text("✔ Équipe d'ingénieurs et techniciens sénégalais certifiés.", 22, y + 35);
    pdf.text("✔ SAV et maintenance préventive assurés sur l'ensemble du territoire national.", 22, y + 43);

    y += 58;

    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text("SEN AURA TECH S.A.R.L. • Dakar, Sénégal • Tél: +221 70 533 46 11 • contact@senauratech.sn", 15, 285);

    const cleanFileName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    pdf.save(cleanFileName);
    return true;
  } catch (err) {
    console.error("Error generating solar brochure PDF:", err);
    return false;
  }
}
