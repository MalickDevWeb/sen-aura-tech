/**
 * Modèles de messages : décisions de l'administration (validation, refus, certification…), envoyés par l'admin sur
 * WhatsApp depuis le bouton « Prévenir sur WhatsApp ». Fonctions pures, un seul endroit pour le texte : ton
 * chaleureux, court, et toujours le chemin vers l'espace. Devis, versements et formations : decisions-followup.ts.
 */
import { SIGNATURE, SPACE_URL, accessLines, hello, join, reasonLine } from "./decision-parts";

export { SPACE_URL } from "./decision-parts";

export function ambassadorValidatedMessage(name: string, code?: string | null): string {
  return join(
    "🎉 *Bienvenue dans le réseau des Ambassadeurs SEN AURA TECH !*",
    "",
    hello(name),
    "Votre candidature est *validée* : vous êtes officiellement ambassadeur. 🌟",
    ...(code ? [`🪪 *Votre matricule :* ${code}`] : []),
    "",
    "Recommandez nos services autour de vous et touchez une commission sur chaque projet signé.",
    "",
    accessLines("Ambassadeur"),
    "Vous y trouverez votre carte, votre QR code personnel et le suivi de vos commissions.",
    "",
    `Ravis de vous compter parmi nous ! 🤝\n${SIGNATURE}`,
  );
}

export function ambassadorRefusedMessage(name: string, reason?: string | null): string {
  return join(
    hello(name),
    "",
    "Merci sincèrement pour votre candidature au programme Ambassadeurs SEN AURA TECH. 🙏",
    "Après étude, nous ne pouvons pas la retenir pour le moment.",
    reasonLine(reason),
    "Ce n'est qu'un au revoir : vous pourrez postuler à nouveau dès que votre situation évolue. Et nos services restent ouverts pour vous et vos proches.",
    "",
    `Avec toute notre considération,\n${SIGNATURE}`,
  );
}

export function ambassadorSuspendedMessage(name: string, code?: string | null, reason?: string | null): string {
  return join(
    hello(name),
    "",
    `Votre matricule ambassadeur${code ? ` *${code}*` : ""} est *suspendu* pour le moment : votre carte et votre QR code s'affichent « inactif ».`,
    reasonLine(reason),
    "Répondez simplement à ce message pour en parler avec nous : nous trouverons la meilleure solution ensemble.",
    "",
    SIGNATURE,
  );
}

export function partnerValidatedMessage(contactName: string, company: string, partnerId?: string | null): string {
  return join(
    "🤝 *Bienvenue parmi les Partenaires SEN AURA TECH !*",
    "",
    hello(contactName),
    `Bonne nouvelle : *${company}* est désormais *partenaire validé*. 🎉`,
    ...(partnerId ? [`🪪 *Votre numéro partenaire :* ${partnerId}`] : []),
    "",
    "Apportez-nous des projets et suivez vos commissions en toute transparence.",
    "",
    accessLines("Partenaire"),
    "",
    `Au plaisir de construire de beaux projets ensemble !\n${SIGNATURE}`,
  );
}

export function partnerRefusedMessage(contactName: string, company: string): string {
  return join(
    hello(contactName),
    "",
    `Merci pour l'intérêt que *${company}* porte à SEN AURA TECH. 🙏`,
    "Après étude, nous ne pouvons pas donner suite à votre demande de partenariat pour le moment.",
    "Notre porte reste ouverte : n'hésitez pas à revenir vers nous dès qu'un nouveau projet se présente.",
    "",
    `Bien cordialement,\n${SIGNATURE}`,
  );
}

export function partnerSuspendedMessage(contactName: string, company: string): string {
  return join(
    hello(contactName),
    "",
    `Le badge partenaire de *${company}* est *suspendu* pour le moment.`,
    "Répondez à ce message pour en discuter : nous restons à votre écoute.",
    "",
    SIGNATURE,
  );
}

export function proCertifiedMessage(name: string): string {
  return join(
    "✅ *Vous êtes maintenant Pro certifié SEN AURA TECH !*",
    "",
    hello(name),
    "Félicitations : votre profil affiche désormais le badge *Certifié* sur la Marketplace. 🏅",
    "Les clients vous font plus confiance et vous recevez vos demandes de réservation directement dans votre espace.",
    "",
    `👉 Gérez vos réservations sur ${SPACE_URL}`,
    "",
    `Bonne réussite !\n${SIGNATURE}`,
  );
}

export function profileActivatedMessage(name: string, profileLabel: string): string {
  return join(
    "🚀 *Votre espace est prêt !*",
    "",
    hello(name),
    `Votre profil *${profileLabel}* est *activé* sur SEN AURA TECH.`,
    "",
    `👉 Connectez-vous sur ${SPACE_URL} avec votre numéro et votre code PIN : tout est prêt pour démarrer.`,
    "",
    `Bienvenue et belle réussite !\n${SIGNATURE}`,
  );
}

export function profileSuspendedMessage(name: string, profileLabel: string): string {
  return join(
    hello(name),
    "",
    `Votre profil *${profileLabel}* est *suspendu* pour le moment.`,
    "Répondez à ce message pour en savoir plus : nous vous aiderons à le réactiver.",
    "",
    SIGNATURE,
  );
}
