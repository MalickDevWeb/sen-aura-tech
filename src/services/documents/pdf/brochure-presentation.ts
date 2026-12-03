/** Présentation officielle de SEN AURA TECH (PDF multi-pages). */
import jsPDF from "jspdf";

/**
 * Generates an executive-grade, multi-page Official Presentation PDF for SEN AURA TECH.
 */
export function generateOfficialPresentationPDF(fileName = "presentation-officielle-sen-aura-tech.pdf"): boolean {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = 210;
    const pageHeight = 297;

    // ==========================================
    // PAGE 1: COVER SLIDE / PAGE DE GARDE
    // ==========================================
    // Deep Navy / Obsidian Background
    pdf.setFillColor(11, 15, 25);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");

    // Decorative Geometric Glow Accents
    pdf.setFillColor(245, 158, 11);
    pdf.circle(180, 40, 60, "F");
    pdf.setFillColor(14, 165, 233);
    pdf.circle(20, 260, 50, "F");

    // Overlay to smooth circles
    pdf.setFillColor(11, 15, 25);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");

    // Gold Top Banner Accent
    pdf.setFillColor(245, 158, 11);
    pdf.rect(0, 0, pageWidth, 6, "F");

    // Logo / Brand Monogram
    pdf.setFillColor(245, 158, 11);
    pdf.roundedRect(25, 45, 32, 32, 4, 4, "F");
    pdf.setTextColor(11, 15, 25);
    pdf.setFontSize(18);
    pdf.setFont("helvetica", "bold");
    pdf.text("SAT", 32, 66);

    // Main Header
    pdf.setTextColor(245, 158, 11);
    pdf.setFontSize(28);
    pdf.setFont("helvetica", "bold");
    pdf.text("SEN AURA TECH", 65, 58);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(13);
    pdf.setFont("helvetica", "bold");
    pdf.text("INGÉNIERIE TECHNOLOGIQUE & ÉNERGIES RENOUVELABLES", 65, 68);

    // Gold Divider
    pdf.setDrawColor(245, 158, 11);
    pdf.setLineWidth(1.2);
    pdf.line(25, 95, 185, 95);

    // Large Document Title
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(30);
    pdf.setFont("helvetica", "bold");
    pdf.text("DOSSIER INSTITUTIONNEL", 25, 125);
    pdf.text("& CATALOGUE DE SOLUTIONS", 25, 140);

    pdf.setTextColor(148, 163, 184);
    pdf.setFontSize(14);
    pdf.setFont("helvetica", "normal");
    pdf.text("La référence des solutions technologiques et solaires au Sénégal", 25, 155);

    // Key Highlights Pillars (3 Cards)
    const pillars = [
      { title: "SOLAIRE HYBRIDE", desc: "Centrales autonomes 24/7 & batteries Lithium garanties 10 ans." },
      { title: "LOGICIEL & ERP", desc: "Applications Web, Mobiles & digitalisation des entreprises." },
      { title: "SÉCURITÉ IA & RÉSEAUX", desc: "Vidéosurveillance 4K, biométrie & infrastructures télécoms." },
    ];

    let pilY = 175;
    pillars.forEach((p, idx) => {
      pdf.setFillColor(22, 30, 49);
      pdf.setDrawColor(245, 158, 11);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(25, pilY, 160, 22, 3, 3, "FD");

      pdf.setFontSize(11);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(245, 158, 11);
      pdf.text(`0${idx + 1}.  ${p.title}`, 32, pilY + 9);

      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(203, 213, 225);
      pdf.text(p.desc, 32, pilY + 16);

      pilY += 27;
    });

    // Cover Footer
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(245, 158, 11);
    pdf.text("ÉDITION NATIONALE 2026 - 2027", 25, 275);

    pdf.setFontSize(8);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(148, 163, 184);
    pdf.text("Dakar Plateau, Sénégal • www.senauratech.com • +221 70 533 46 11", 25, 282);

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
      pdf.text(`● ${pol.title}`, 20, contentY + 7);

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

    contentY = 38;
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

    // Save PDF
    const cleanFileName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
    pdf.save(cleanFileName);
    return true;
  } catch (err) {
    console.error("Error generating official presentation PDF:", err);
    console.error("Erreur lors de la génération de la présentation officielle PDF.");
    return false;
  }
}
