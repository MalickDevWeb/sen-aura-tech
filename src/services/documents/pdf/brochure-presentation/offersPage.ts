/** Présentation officielle, page 3 : catalogue des offres et contacts. */
import type jsPDF from "jspdf";

export function drawOffersPage(pdf: jsPDF, pageWidth: number): void {
  // ==========================================
  // PAGE 3: CATALOGUE DES OFFRES & CONTACTS
  // ==========================================
  pdf.addPage();

  // Top Header Banner
  pdf.setFillColor(15, 23, 42);
  pdf.rect(0, 0, pageWidth, 28, "F");

  pdf.setTextColor(245, 158, 11);
  pdf.setFontSize(14);
  pdf.setFont("helvetica", "bold");
  pdf.text("SEN AURA TECH SÉNÉGAL", 15, 14);

  pdf.setTextColor(203, 213, 225);
  pdf.setFontSize(9);
  pdf.setFont("helvetica", "normal");
  pdf.text("SOLUTIONS COMMERCIALES CLÉ EN MAIN & CONTACTS", 15, 21);

  let contentY = 38;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(14);
  pdf.setFont("helvetica", "bold");
  pdf.text("3. PACKS POPULAIRES RECOMMANDÉS", 15, contentY);
  contentY += 7;

  const commercialPacks = [
    {
      name: "PACK VILLA SOLAIRE SÉRÉNITÉ (5.5 KVA)",
      price: "À partir de 1 200 000 FCFA",
      spec: "Onduleur Hybride 5.5KVA + 4 Panneaux Monocristallins 550W + Batterie Lithium 4.8kWh. Autonomie totale 24h/24 sans interruption.",
    },
    {
      name: "PACK VIDÉOSURVEILLANCE 4K CONNECTÉE (4 CAMÉRAS)",
      price: "À partir de 295 000 FCFA",
      spec: "4 caméras Dahua vision nocturne couleur + Enregistreur NVR 1To + Application mobile sans abonnement. Alertes instantanées sur smartphone.",
    },
    {
      name: "ERP GESTION COMMERCIALE & STOCK SEN AURA",
      price: "À partir de 500 000 FCFA",
      spec: "Licence complète gestion des ventes, caisse tactile, inventaire automatique, rapports financiers et support d'intégration.",
    },
    {
      name: "DÉVELOPPEMENT D'APPLICATION SUR-MESURE",
      price: "Sur Devis (Dès 1 500 000 FCFA)",
      spec: "Conception UI/UX, architecture Cloud sécurisée, passerelle Wave/OM/Carte bancaire, formation des administrateurs.",
    },
  ];

  commercialPacks.forEach((cp) => {
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(203, 213, 225);
    pdf.roundedRect(15, contentY, 180, 26, 2, 2, "FD");

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text(cp.name, 20, contentY + 7);

    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(217, 119, 6);
    pdf.text(cp.price, 125, contentY + 7);

    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(71, 85, 105);
    const sp = pdf.splitTextToSize(cp.spec, 170);
    pdf.text(sp, 20, contentY + 13);

    contentY += 30;
  });

  contentY += 4;

  // Contact and Engagement Box
  pdf.setFillColor(15, 23, 42);
  pdf.roundedRect(15, contentY, 180, 68, 4, 4, "F");

  pdf.setTextColor(245, 158, 11);
  pdf.setFontSize(13);
  pdf.setFont("helvetica", "bold");
  pdf.text("CONTACT & PRISE DE RENDEZ-VOUS :", 22, contentY + 12);

  pdf.setFontSize(9.5);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(255, 255, 255);
  pdf.text("• Siège Social : Avenue Léopold Sédar Senghor, Thiès, Sénégal", 22, contentY + 22);
  pdf.text("• Bureau Régional Dakar : Dakar Plateau, Sénégal", 22, contentY + 29);
  pdf.text("• Ligne Directe & WhatsApp Pro : +221 70 533 46 11 / +221 33 800 00 00", 22, contentY + 36);
  pdf.text("• Courriel Officiel : contact@senauratech.sn / direction@senauratech.sn", 22, contentY + 43);
  pdf.text("• Portail Digital Web : https://www.senauratech.com", 22, contentY + 50);

  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  pdf.text("NINEA : 0098452102Y2 • Registre du Commerce de Dakar • Agrément National", 22, contentY + 60);
}
