/** Messages WhatsApp de l'Academy (hors paiement d'une formation : voir messages/payments.ts). */

export function bootcampApplicationMessage(p: {
  track: string;
  name: string;
  email: string;
  phone: string;
  experience: string;
}): string {
  return `🚀 *CANDIDATURE BOOTCAMP SEN AURA ACADEMY*

Track sélectionné : *${p.track}*
👤 Candidat : *${p.name}*
📧 Email : ${p.email}
📞 Téléphone/WhatsApp : *+221 ${p.phone}*
🎯 Niveau actuel : ${p.experience}

Je souhaite valider ma candidature et les modalités de paiement mobile (Wave / Orange Money).`;
}
