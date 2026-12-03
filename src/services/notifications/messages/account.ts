/** Modèles de messages : compte et sécurité (code PIN, validation de compte). Un seul endroit pour le texte. */

export const PORTAL_URL = "https://www.senauratech.com";

const intl = (phone: string) => {
  const n = (phone || "").replace(/\D/g, "");
  return n.startsWith("221") ? `+${n}` : `+221 ${n}`;
};

/** Admin → client : nouveau code PIN après réinitialisation. */
export function resetPinMessage(
  userName: string,
  phone: string,
  newPin: string,
  userRole = "Utilisateur / Client",
): string {
  const formatted = intl(phone);
  return `🔑 *SEN AURA TECH - Votre Nouveau Code PIN de Connexion*

Bonjour *${userName || "Cher Membre"}* (${userRole}),
Votre demande de réinitialisation de code d'accès a été traitée avec succès par l'Administrateur SEN AURA TECH.

📱 *Numéro de Connexion :* ${formatted}
🔐 *VOTRE NOUVEAU CODE PIN :* *${newPin}*

👉 *Connexion Immédiate :*
Saisissez votre numéro (*${formatted}*) et ce Code PIN (*${newPin}*) sur la plateforme pour accéder directement à votre espace.

⚠️ *Conseil de Sécurité :*
Ne transmettez jamais ce code à un tiers. Vous pourrez le modifier à tout moment dans votre espace (Paramètres > Sécurité).

🌐 *Portail SEN AURA TECH :* ${PORTAL_URL}`;
}

/** Client → admin : demande de réinitialisation du code PIN oublié. */
export function forgotPinRequestMessage(userPhone: string, userName?: string): string {
  return `🔐 *SEN AURA TECH - Demande de Réinitialisation de Code PIN*

Bonjour Administrateur SEN AURA TECH,
J'ai oublié mon Code PIN secret pour mon compte associé au numéro :
📱 *Numéro :* ${intl(userPhone)}${userName ? `\n👤 *Nom :* ${userName}` : ""}

Merci de bien vouloir générer un nouveau code PIN sécurisé et de me le renvoyer directement ici sur WhatsApp afin que je puisse me reconnecter.`;
}

/** Code de sécurité à usage unique. */
export function otpMessage(userName: string, otpCode: string): string {
  return `🔐 *SEN AURA TECH - Code de Validation Sécurité (Usage Unique)*

Bonjour *${userName}*,
Votre code de sécurité cryptographique à usage unique est :

👉 *CODE SECRET :* *${otpCode}*

⚠️ Ne partagez ce code avec personne. Valable 10 minutes.`;
}

/** Validation d'un compte, d'un projet ou d'un ambassadeur, avec les identifiants. */
export function approvalMessage(
  userName: string,
  phone: string,
  pin: string,
  type: "projet" | "ambassadeur" | "client" = "client",
  details = "",
): string {
  const title = {
    projet: "🚀 *SEN AURA TECH - Validation de Projet*",
    ambassadeur: "🌟 *SEN AURA TECH - Bienvenue dans le Réseau Ambassadeur*",
    client: "💼 *SEN AURA TECH - Activation de Votre Compte Client*",
  }[type];
  const desc = {
    projet: `Votre projet tech ${details ? `(*${details}*)` : ""} a été validé avec succès par l'équipe d'ingénierie SEN AURA TECH !`,
    ambassadeur: `Votre profil Ambassadeur ${details ? `(#${details})` : ""} est officiellement activé. Vous pouvez dès maintenant enregistrer des prospects et toucher vos commissions !`,
    client: "Votre compte client a été créé et activé avec succès.",
  }[type];
  return `${title}

Bonjour *${userName}*,
${desc}

📱 *Vos identifiants de connexion au Portail SEN AURA TECH :*
- Identifiant : *${phone}*
- Code secret (PIN) : *${pin}*

👉 Accéder au Portail : ${PORTAL_URL}

Merci de faire confiance à SEN AURA TECH !`;
}
