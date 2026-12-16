export type ProviderId = "cloudinary" | "wave" | "orange_money" | "email" | "whatsapp" | "web_push";
export type IntegrationField = { key: string; label: string; secret?: boolean; select?: boolean };
export type IntegrationProvider = { id: ProviderId; label: string; fields: IntegrationField[] };

export const INTEGRATION_PROVIDERS: IntegrationProvider[] = [
  {
    id: "cloudinary",
    label: "Cloudinary — médias",
    fields: [
      { key: "nom", label: "Cloud name" },
      { key: "cle_api", label: "API key" },
      { key: "secret", label: "API secret", secret: true },
    ],
  },
  {
    id: "wave",
    label: "Wave — paiements",
    fields: [
      { key: "api_key", label: "Clé API", secret: true },
      { key: "webhook_secret", label: "Secret du webhook", secret: true },
      { key: "signing_secret", label: "Secret de signature (facultatif)", secret: true },
    ],
  },
  {
    id: "orange_money",
    label: "Orange Money — paiements",
    fields: [
      { key: "client_id", label: "Client ID" },
      { key: "client_secret", label: "Client secret", secret: true },
      { key: "merchant_key", label: "Clé marchand", secret: true },
      { key: "environment", label: "Environnement", select: true },
    ],
  },
  {
    id: "email",
    label: "E-mail — Brevo / Resend",
    fields: [
      { key: "api_key", label: "Clé API (Brevo ou Resend)", secret: true },
      { key: "from", label: "Adresse expéditeur (ex. SEN AURA TECH <contact@senauratech.com>)" },
      { key: "api_url", label: "URL API (Brevo : https://api.brevo.com/v3/smtp/email)" },
    ],
  },
  {
    id: "web_push",
    label: "Notifications Push — VAPID",
    fields: [
      { key: "public_key", label: "Clé publique VAPID (VAPID_PUBLIC_KEY)" },
      { key: "private_key", label: "Clé privée VAPID (VAPID_PRIVATE_KEY)", secret: true },
      { key: "subject", label: "Sujet VAPID (ex. mailto:senauratech@gmail.com)" },
    ],
  },
  {
    id: "whatsapp",
    label: "WhatsApp Business — Meta",
    fields: [
      { key: "phone_id", label: "Phone number ID" },
      { key: "token", label: "Jeton d'accès", secret: true },
    ],
  },
];

export const INITIAL_INTEGRATION_VALUES: Record<ProviderId, Record<string, string>> = {
  cloudinary: { nom: "", cle_api: "", secret: "" },
  wave: { api_key: "", webhook_secret: "", signing_secret: "" },
  orange_money: { client_id: "", client_secret: "", merchant_key: "", environment: "sandbox" },
  email: { api_key: "", from: "", api_url: "https://api.brevo.com/v3/smtp/email" },
  whatsapp: { phone_id: "", token: "" },
  web_push: { public_key: "", private_key: "", subject: "mailto:senauratech@gmail.com" },
};

export type IntegrationStatus = { encryptionReady: boolean; configuredProviders: string[] };
