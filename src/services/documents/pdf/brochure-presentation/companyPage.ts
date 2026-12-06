/** Présentation officielle, page 2 : vision, mission et chiffres clés. */
import type jsPDF from "jspdf";

export function drawCompanyPage(pdf: jsPDF, pageWidth: number): void {
  // ==========================================
  // PAGE 2: VISION, MISSION & CHIFFRES CLÉS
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
  pdf.text("PRÉSENTATION DE L'ENTREPRISE & VISION NATIONALE", 15, 21);

  // Section 1: Qui Sommes-Nous
  let contentY = 42;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(16);
  pdf.setFont("helvetica", "bold");
  pdf.text("1. À PROPOS DE SEN AURA TECH", 15, contentY);
  contentY += 8;

  pdf.setFontSize(10);
  pdf.setFont("helvetica", "normal");
  pdf.setTextColor(51, 65, 85);
  const aboutText =
    "SEN AURA TECH est une entreprise sénégalaise pionnière, spécialisée dans l'ingénierie des hautes technologies, la transition énergétique solaire et le développement logiciel pour le secteur public et privé. Notre mission est d'accélérer l'autonomie technologique et énergétique des ménages, PME et grandes institutions à travers tout le Sénégal et la sous-région.";
  const wrappedAbout = pdf.splitTextToSize(aboutText, 180);
  pdf.text(wrappedAbout, 15, contentY);
  contentY += wrappedAbout.length * 5.5 + 8;

  // Chiffres Clés (4 Metric Boxes)
  pdf.setTextColor(180, 83, 9);
  pdf.setFontSize(12);
  pdf.setFont("helvetica", "bold");
  pdf.text("CHIFFRES CLÉS & RAYONNEMENT :", 15, contentY);
  contentY += 6;

  const stats = [
    { num: "500+", label: "Installations Solaires & Vidéo" },
    { num: "14", label: "Régions du Sénégal Couvertes" },
    { num: "99.8%", label: "Taux de Satisfaction Clients" },
    { num: "24/7", label: "Support Technique & Télésurveillance" },
  ];

  const boxW = 42;
  stats.forEach((st, i) => {
    const bX = 15 + i * 46;
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.roundedRect(bX, contentY, boxW, 22, 2, 2, "FD");

    pdf.setFontSize(14);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(15, 23, 42);
    pdf.text(st.num, bX + 6, contentY + 9);

    pdf.setFontSize(7.5);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(71, 85, 105);
    const wrappedLabel = pdf.splitTextToSize(st.label, 36);
    pdf.text(wrappedLabel, bX + 6, contentY + 15);
  });

  contentY += 32;

  // Section 2: Nos 4 Pôles d'Excellence
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(16);
  pdf.setFont("helvetica", "bold");
  pdf.text("2. NOS 4 PÔLES D'ACTIVITÉS PRINCIPAUX", 15, contentY);
  contentY += 8;

  const poles = [
    {
      title: "PÔLE ÉNERGIE & SOLAIRE HYBRIDE",
      desc: "Ingénierie, dimensionnement et fourniture de systèmes solaires photovoltaïques autonomes, onduleurs hybrides Pure Sine et parcs de stockage Lithium LiFePO4 pour éliminer les coupures d'électricité.",
    },
    {
      title: "PÔLE DIGITAL & ÉDITION DE LOGICIELS",
      desc: "Développement d'applications Web et Mobiles sur-mesure, plateformes ERP de gestion commerciale, systèmes de facturation et intégration des passerelles de paiement (Wave, Orange Money).",
    },
    {
      title: "PÔLE SÉCURITÉ ÉLECTRONIQUE & IA",
      desc: "Systèmes de vidéosurveillance 4K Dahua/Hikvision avec intelligence artificielle (détection humaine et franchissement), alarmes anti-intrusion sans fil et contrôle d'accès biométrique.",
    },
    {
      title: "PÔLE FORMATION (SEN AURA ACADEMY)",
      desc: "Certifications pratiques et professionnalisantes en énergie solaire, cybersécurité, développement fullstack et intelligence artificielle délivrées à nos campus de Dakar et Thiès.",
    },
  ];

  poles.forEach((pol, idx) => {
    pdf.setFillColor(idx % 2 === 0 ? 254 : 241, idx % 2 === 0 ? 243 : 245, idx % 2 === 0 ? 199 : 249);
    pdf.setDrawColor(245, 158, 11);
    pdf.setLineWidth(0.2);
    pdf.roundedRect(15, contentY, 180, 24, 2, 2, "FD");

    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(180, 83, 9);
    pdf.text(`• ${pol.title}`, 20, contentY + 7);

    pdf.setFontSize(8.5);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(51, 65, 85);
    const pText = pdf.splitTextToSize(pol.desc, 170);
    pdf.text(pText, 20, contentY + 13);

    contentY += 28;
  });

  // Page 2 Footer
  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  pdf.text("Page 2/3 — Dossier Institutionnel SEN AURA TECH", 15, 285);
}
