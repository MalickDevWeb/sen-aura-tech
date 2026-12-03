import React from "react";
import { sessionActions } from "@/shared/shell";
import { ArrowRight, CheckCircle2, Phone, ShieldAlert, Sparkles } from "lucide-react";
import { UserRole } from "@/services/api/contracts";
import { Button } from "@/shared/ui/Button";

interface AuthProRegisteredModalProps {
  isOpen: boolean;
  phone: string;
  fullName: string;
  role: UserRole;
  isTrial: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  setProRegisteredModal: React.Dispatch<React.SetStateAction<any>>;
}

const roleLabel = (role: UserRole, labels: [formateur: string, vendeur: string, pro: string]) =>
  role === "FORMATEUR" ? labels[0] : role === "VENDEUR" ? labels[1] : labels[2];

/**
 * Étape affichée après l'inscription d'un professionnel (prestataire, formateur, vendeur),
 * dans le volet formulaire de la fenêtre de connexion (pas de fenêtre supplémentaire).
 */
export const AuthProRegisteredModal: React.FC<AuthProRegisteredModalProps> = ({
  isOpen,
  phone,
  fullName,
  role,
  isTrial,
  onClose,
  onSuccess,
  setProRegisteredModal,
}) => {
  if (!isOpen) return null;

  const finish = () => {
    setProRegisteredModal(null);
    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="flex flex-col gap-5" role="status">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
        {isTrial ? (
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        ) : (
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        )}
      </span>

      <h3 className="font-display text-[20px] font-extrabold leading-snug text-navy-900">
        {isTrial
          ? "Félicitations ! Votre offre de gratuité 30 jours est activée"
          : `Inscription ${roleLabel(role, ["Formateur", "Boutique", "Prestataire"])} enregistrée — compte en attente de validation`}
      </h3>

      {isTrial ? (
        <div className="space-y-4 text-[14px] leading-relaxed text-ink-700">
          <p>
            Bienvenue <strong className="text-navy-900">{fullName}</strong> ! Vous bénéficiez de l'accès{" "}
            <strong className="text-navy-900">
              {roleLabel(role, ["Formateur Découverte", "Boutique Découverte", "Pro Découverte"])}
            </strong>{" "}
            gratuit pour{" "}
            {roleLabel(role, [
              "publier vos formations, gérer vos apprenants et être visible sur l'Academy.",
              "mettre en ligne vos équipements, recevoir des commandes directes et tester la Marketplace Shop.",
              "publier vos réalisations, recevoir des demandes d'intervention directes des clients et tester le réseau SEN AURA TECH.",
            ])}
          </p>
          <div className="rounded-2xl border border-success-500/30 bg-success-500/5 p-4">
            <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-navy-900">
              <Sparkles className="h-4 w-4 text-gold-600" aria-hidden="true" /> Avantages de lancement activés
            </p>
            <ul className="mt-2 space-y-1.5 text-[13px] text-ink-700">
              {[
                "Profil & fiche débloqués pour modification en direct",
                "Visibilité immédiate auprès des visiteurs et clients en temps réel",
                "Réception des notifications de commandes & missions directes",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-500" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="space-y-4 text-[14px] leading-relaxed text-ink-700">
          <p>
            Merci <strong className="text-navy-900">{fullName}</strong>. Votre dossier d'inscription en tant que{" "}
            <strong className="text-navy-900">
              {roleLabel(role, ["formateur académique", "vendeur / boutique agréée", "prestataire professionnel"])}
            </strong>{" "}
            a bien été transmis à la direction SEN AURA TECH.
          </p>
          <div className="rounded-2xl border border-ink-200 bg-ink-50 p-4">
            <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-navy-900">
              <Phone className="h-4 w-4 text-gold-600" aria-hidden="true" /> Notification de validation automatique
            </p>
            <p className="mt-1.5 text-[13px] text-ink-600">
              Dès que votre profil aura été validé par la direction, vous recevrez automatiquement un message officiel
              par <strong className="text-navy-900">WhatsApp (+221 {phone})</strong> et par{" "}
              <strong className="text-navy-900">e-mail</strong> avec vos accès complets.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5 pt-1">
        {isTrial ? (
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            iconRight={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            onClick={finish}
          >
            {roleLabel(role, [
              "Accéder à mon espace Formateur",
              "Accéder à mon espace Vendeur",
              "Accéder à mon espace Prestataire",
            ])}
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
              className="whitespace-normal"
              onClick={() => {
                sessionActions.activateProFreeTrial();
                setProRegisteredModal((prev: any) => (prev ? { ...prev, isTrial: true } : null));
              }}
            >
              Activer mon offre de gratuité 30 jours
            </Button>
            <Button variant="ghost" fullWidth onClick={finish}>
              Compris, j'attends la validation
            </Button>
          </>
        )}
      </div>
    </div>
  );
};
