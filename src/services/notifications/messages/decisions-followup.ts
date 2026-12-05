/** Modèles de messages : devis prêt, versement effectué ou refusé, inscription à une formation. Fonctions pures. */
import { SIGNATURE, SPACE_URL, hello, join, reasonLine } from "./decision-parts";

export function quoteProposalMessage(name: string, quoteId: string): string {
  return join(
    "📄 *Votre devis est prêt !*",
    "",
    hello(name),
    `Notre proposition pour votre demande *${quoteId}* est disponible.`,
    "",
    `👉 Consultez-la et téléchargez votre devis PDF sur ${SPACE_URL} (rubrique « Mes devis »), puis acceptez-la en un clic.`,
    "Une question ? Répondez simplement à ce message.",
    "",
    SIGNATURE,
  );
}

export function payoutPaidMessage(name: string, amount: string, method: string, ref?: string | null): string {
  return join(
    "💸 *Votre versement est effectué !*",
    "",
    hello(name),
    `Nous venons de vous verser *${amount}* par ${method}.`,
    ...(ref ? [`🔖 *Référence :* ${ref}`] : []),
    "",
    `👉 Retrouvez l'historique dans votre espace : ${SPACE_URL}`,
    "",
    `Merci pour votre confiance !\n${SIGNATURE}`,
  );
}

export function payoutRejectedMessage(name: string, amount: string, reason?: string | null): string {
  return join(
    hello(name),
    "",
    `Votre demande de retrait de *${amount}* n'a pas pu être traitée.`,
    reasonLine(reason),
    "Votre solde reste disponible : vous pouvez refaire une demande depuis votre espace, ou nous répondre ici.",
    "",
    SIGNATURE,
  );
}

export function enrollmentValidatedMessage(name: string, courseTitle: string): string {
  return join(
    "🎓 *Votre inscription est confirmée !*",
    "",
    hello(name),
    `Votre paiement est bien reçu : vous avez accès à la formation *« ${courseTitle} »*.`,
    "",
    `👉 Commencez dès maintenant sur ${SPACE_URL} (rubrique « Mes formations »).`,
    "",
    `Bonne formation !\n${SIGNATURE}`,
  );
}

export function enrollmentRefusedMessage(name: string, courseTitle: string): string {
  return join(
    hello(name),
    "",
    `Votre inscription à *« ${courseTitle} »* n'a pas pu être confirmée : nous n'avons pas retrouvé le paiement.`,
    "Répondez à ce message avec la référence de votre transaction et nous régularisons très vite. 🙏",
    "",
    SIGNATURE,
  );
}

/** Candidature (CV) : entretien, retenue ou refusée ; vide pour les autres statuts (rien à annoncer). */
export function candidatureMessage(name: string, status: string, offerTitle?: string | null): string {
  const about = offerTitle ? ` pour le poste *« ${offerTitle} »*` : "";
  if (status === "ENTRETIEN")
    return join(
      "📅 *Bonne nouvelle : votre candidature a retenu notre attention !*",
      "",
      hello(name),
      `Merci pour votre candidature${about}. Nous aimerions vous rencontrer pour un entretien.`,
      "Répondez à ce message avec vos disponibilités de la semaine : nous fixons le rendez-vous ensemble.",
      "",
      `À très vite !\n${SIGNATURE}`,
    );
  if (status === "RETENUE")
    return join(
      "🎉 *Félicitations, votre candidature est retenue !*",
      "",
      hello(name),
      `Nous sommes heureux de vous annoncer que votre candidature${about} est *retenue*.`,
      "Répondez à ce message : nous vous présentons les prochaines étapes pour démarrer.",
      "",
      `Bienvenue dans l'aventure SEN AURA TECH ! 🚀\n${SIGNATURE}`,
    );
  if (status === "REFUSEE")
    return join(
      hello(name),
      "",
      `Merci pour votre candidature${about} et pour le temps consacré. 🙏`,
      "Après étude, nous ne pouvons pas y donner suite pour le moment.",
      "Nous gardons votre profil : nous reviendrons vers vous si une opportunité correspond à votre parcours.",
      "",
      `Bonne continuation,\n${SIGNATURE}`,
    );
  return "";
}
