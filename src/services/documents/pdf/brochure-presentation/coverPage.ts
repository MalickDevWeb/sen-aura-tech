/** Présentation officielle, page 1 : page de garde. */
import type jsPDF from "jspdf";

export function drawCoverPage(pdf: jsPDF, pageWidth: number, pageHeight: number): void {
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
}
