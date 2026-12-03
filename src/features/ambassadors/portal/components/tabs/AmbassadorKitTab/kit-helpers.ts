/** Logos officiels proposés au téléchargement. */
export const LOGOS = [
  { file: "/brand/logo-stacked.png", name: "Logo complet", note: "Fonds clairs", dark: false },
  { file: "/brand/logo-mark.png", name: "Emblème", note: "Fonds clairs", dark: false },
  { file: "/brand/logo-mark-light.png", name: "Emblème clair", note: "Fonds marine ou photo", dark: true },
];

/** Messages types de prospection, avec le matricule et le lien personnel. */
export function pitchTemplates(code: string, link: string) {
  return `MODÈLES DE MESSAGES — PROGRAMME AMBASSADEURS SEN AURA TECH
Matricule ambassadeur : ${code}
Lien personnel : ${link}

1. ÉNERGIE SOLAIRE (villas, bureaux, commerces)
Bonjour [Nom], je suis ambassadeur officiel SEN AURA TECH.
Face aux coupures et aux factures d'électricité, SEN AURA TECH installe des systèmes solaires hybrides avec batteries lithium et bascule automatique.
Souhaitez-vous qu'un technicien étudie gratuitement votre besoin ? Voici le lien pour en savoir plus : ${link}

2. VIDÉOSURVEILLANCE (commerces, chantiers, résidences)
Bonjour [Nom], saviez-vous que vous pouvez surveiller vos locaux 24 h/24 depuis votre téléphone ?
SEN AURA TECH installe des caméras 4K avec détection intelligente et alertes.
Je peux vous mettre en relation avec leur équipe : ${link}

3. ERP & GESTION COMMERCIALE (boutiques, grossistes)
Bonjour [Nom], pour suivre vos ventes, vos stocks et votre caisse (avec Wave et Orange Money), SEN AURA TECH propose un logiciel simple, sur mobile et ordinateur.
Une démonstration de 10 minutes vous intéresse ? ${link}

4. APPLICATION WEB / MOBILE SUR MESURE
Bonjour [Nom], SEN AURA TECH conçoit des sites et applications adaptés à votre activité, avec paiement mobile intégré.
Décrivez-moi votre projet, je transmets à leur équipe : ${link}
`;
}

export function downloadText(content: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
