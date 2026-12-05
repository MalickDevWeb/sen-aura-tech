import * as Sentry from "@sentry/nextjs";

const isDev = process.env.NODE_ENV === "development";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE || process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,

  // Capture 100 % des traces en développement, 10 % en production
  tracesSampleRate: isDev ? 1.0 : 0.1,

  integrations: [
    Sentry.replayIntegration(),
    Sentry.feedbackIntegration({
      // Ouvert à la demande sur erreur via SentryReportButton pour ne pas chevaucher le bouton WhatsApp
      autoInject: false,
      colorScheme: "system",
      showBranding: false,
      triggerLabel: "Signaler un problème",
      triggerAriaLabel: "Signaler un problème",
      formTitle: "Signaler un problème",
      submitButtonLabel: "Envoyer le signalement",
      cancelButtonLabel: "Annuler",
      confirmButtonLabel: "Confirmer",
      addScreenshotButtonLabel: "Ajouter une capture d'écran",
      removeScreenshotButtonLabel: "Retirer la capture",
      nameLabel: "Nom",
      namePlaceholder: "Votre nom",
      emailLabel: "E-mail",
      emailPlaceholder: "votre.email@exemple.com",
      isRequiredLabel: "(obligatoire)",
      messageLabel: "Description",
      messagePlaceholder: "Que s'est-il passé ? Qu'attendiez-vous ?",
      successMessageText: "Merci pour votre retour ! Notre équipe a bien reçu votre signalement.",
      highlightToolText: "Surligner",
      hideToolText: "Masquer",
      removeHighlightText: "Supprimer",
      errorEmptyMessageText: "Veuillez décrire le problème rencontré.",
      errorNoClientText: "Le service de signalement n'est pas disponible pour le moment.",
      errorTimeoutText: "Le délai d'envoi a expiré. Veuillez réessayer.",
      errorForbiddenText: "L'envoi depuis ce domaine n'est pas autorisé.",
      errorGenericText: "Impossible d'envoyer le signalement. Vérifiez votre connexion et réessayez.",
    }),
  ],

  // Session Replay : 10 % des sessions, 100 % des sessions avec erreur
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
