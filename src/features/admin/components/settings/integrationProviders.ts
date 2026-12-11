export type ProviderId = "cloudinary" | "wave" | "orange_money" | "email" | "whatsapp";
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
    label: "E-mail — Resend",
    fields: [
      { key: "api_key", label: "Clé API", secret: true },
      { key: "from", label: "Adresse expéditeur (ex. SEN AURA <contact@exemple.sn>)" },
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
  email: { api_key: "", from: "" },
  whatsapp: { phone_id: "", token: "" },
};

export type IntegrationStatus = { encryptionReady: boolean; configuredProviders: string[] };
