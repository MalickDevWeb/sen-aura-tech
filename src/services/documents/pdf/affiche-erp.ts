/** Affiche solutions digitales / ERP. */
import jsPDF from "jspdf";

/**
 * Generates an HD marketing sheet PDF for Digital Solutions & ERP.
 */
export function generateDigitalERPAffichePDF(fileName = "affiche-solutions-digitales-erp.pdf"): boolean {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;

    // Background
    pdf.setFillColor(11, 15, 25);
    pdf.rect(0, 0, pageWidth, 297, "F");

    pdf.setFillColor(245, 158, 11);
    pdf.rect(0, 0, pageWidth, 5, "F");

    // Header
    pdf.setTextColor(245, 158, 11);
    pdf.setFontSize(26);
    pdf.setFont("helvetica", "bold");
    pdf.text("SEN AURA TECH", 15, 28);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(16);
    pdf.setFont("helvetica", "bold");
    pdf.text("SOLUTIONS DIGITALES & LOGICIELS ERP", 15, 40);

    pdf.setTextColor(148, 163, 184);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "normal");
    pdf.text("Digitalisez vos opérations, boostez votre rentabilité.", 15, 48);

    // Feature Blocks
    const features = [
      {
        title: "LOGICIEL ERP & GESTION COMMERCIALE",
        points: [
          "Gestion de stocks multi-boutiques en temps réel",
          "Point de vente tactile (POS) et facturation normalisée",
          "Suivi des dettes clients, fournisseurs et trésorerie",
          "Statistiques de rentabilité et marges automatiques",
        ],
      },
      {
        title: "APPLICATIONS WEB & MOBILES SUR-MESURE",
        points: [
          "Sites e-commerce et catalogues interactifs",
          "Intégration instantanée des paiements Wave & Orange Money",
          "Espace client sécurisé et notifications SMS automatiques",
          "Applications Android & iOS natives ultra-performantes",
        ],
      },
      {
        title: "CYBERSÉCURITÉ & INFRASTRUCTURES CLOUD",
        points: [
          "Sauvegardes automatiques chiffrées sur Cloud sécurisé",
          "Audit de sécurité réseau et pare-feu d'entreprise",
          "Mise en conformité CDP (Commission des Données Personnelles)",
        ],
      },
    ];

    let currentY = 62;
    features.forEach((feat) => {
      pdf.setFillColor(22, 30, 49);
      pdf.setDrawColor(245, 158, 11);
      pdf.setLineWidth(0.4);
      pdf.roundedRect(15, currentY, 180, 52, 3, 3, "FD");

      pdf.setFontSize(12);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(245, 158, 11);
      pdf.text(feat.title, 22, currentY + 10);

      pdf.setFontSize(9.5);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(226, 232, 240);

      let pY = currentY + 19;
      feat.points.forEach((pt) => {
        pdf.text(`✔  ${pt}`, 22, pY);
        pY += 7.5;
      });

      currentY += 60;
    });

    // CTA
    pdf.setFillColor(245, 158, 11);
    pdf.roundedRect(15, currentY + 5, 180, 30, 3, 3, "F");

    pdf.setFontSize(13);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(11, 15, 25);
    pdf.text("DEMANDEZ VOTRE DÉMONSTRATION GRATUITE", 22, currentY + 17);

    pdf.setFontSize(9.5);
    pdf.setFont("helvetica", "bold");
    pdf.text("Contactez notre équipe : +221 70 533 46 11 • contact@senauratech.sn", 22, currentY + 26);

    const cleanFileName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    pdf.save(cleanFileName);
    return true;
  } catch (err) {
    console.error("Error generating digital ERP affiche:", err);
    return false;
  }
}
