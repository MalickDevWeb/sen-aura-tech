import React, { useState, useEffect } from "react";
import { getSession, guestContact, quoteDraft, signupIntent } from "@/shared/shell";
import type { UserRole } from "@/services/api/contracts";
import { Dialog } from "@/shared/overlays/Dialog";
import { Notice } from "@/shared/ui/Notice";
import { AuthLoginForm } from "../AuthLoginForm";
import { AuthRegisterForm } from "../AuthRegisterForm";
import { AuthProRegisteredModal } from "../AuthProRegisteredModal";
import { type AuthPrefill, toLocalPhone } from "../authPrefill";
import { AuthModalBrandPanels } from "./AuthModalBrandPanels";
import { AuthSessionBanner } from "./AuthSessionBanner";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  forceLoginOnly?: boolean;
  /** Message en tête du formulaire (ex. session expirée), à la place du rappel de la session ouverte */
  notice?: string | null;
}

type ProRegisteredState = {
  isOpen: boolean;
  phone: string;
  fullName: string;
  role: UserRole;
  isTrial: boolean;
} | null;

/**
 * Fenêtre de connexion / création de compte.
 * Rendue dans le Dialog partagé (système de fenêtres unique) : volet marine à gauche
 * (desktop), formulaire à droite ; en mobile, feuille pleine hauteur avec bandeau marine.
 */
export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, forceLoginOnly = false, notice }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  // Ce qui a déjà été saisi (demande de devis, champ téléphone de la connexion) : jamais redemandé
  const [prefill, setPrefill] = useState<AuthPrefill>({});
  useEffect(() => {
    if (!isOpen) {
      setPrefill({}); // le PIN éventuel ne survit pas à la fermeture
      signupIntent.clear();
      return;
    }
    // « Ouvrir ma boutique », « Rejoignez-nous » : création de compte, rôle déjà choisi
    const role = signupIntent.get() ?? undefined;
    const draft = quoteDraft.get();
    // Session expirée : le numéro du compte est déjà connu, seul le PIN est redemandé
    const expiredPhone = notice && getSession().isLoggedIn ? getSession().user.phone : undefined;
    // Visiteur qui vient d'envoyer une demande sans compte : création du compte, nom et numéro repris.
    const invite = draft ? null : guestContact.get();
    setPrefill({
      fullName: draft?.userName || invite?.fullName || undefined,
      phone: expiredPhone
        ? toLocalPhone(expiredPhone)
        : draft?.userPhone || invite?.phone
          ? toLocalPhone(draft?.userPhone || invite?.phone)
          : undefined,
      email: draft?.userEmail || undefined,
      role,
    });
    if (invite || role) setIsRegisterMode(true);
  }, [isOpen, notice]);
  const goRegister = (phone: string, pin?: string) => {
    setPrefill((p) => ({
      ...p,
      ...(phone ? { phone: toLocalPhone(phone) } : {}),
      ...(pin ? { pin } : {}),
      unknownPhone: true,
    }));
    setError("");
    setIsRegisterMode(true);
  };
  const [error, setError] = useState("");
  const [proRegisteredModal, setProRegisteredModal] = useState<ProRegisteredState>(null);

  const showRegister = isRegisterMode && !proRegisteredModal?.isOpen;
  const panelTitle = proRegisteredModal?.isOpen ? "Bienvenue" : isRegisterMode ? "Créer un compte" : "Connexion";

  const switchMode = (register: boolean) => {
    setIsRegisterMode(register);
    setError("");
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="xl"
      bare
      ariaLabel={isRegisterMode ? "Créer un compte SEN AURA TECH" : "Connexion à votre espace SEN AURA TECH"}
    >
      <div
        className={`flex min-h-[92dvh] flex-col sm:min-h-0 md:grid md:h-[min(88dvh,760px)] md:min-h-0 ${
          isRegisterMode
            ? "md:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)]"
            : "md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]"
        }`}
      >
        <AuthModalBrandPanels isRegisterMode={isRegisterMode} panelTitle={panelTitle} />

        {/* Formulaire */}
        {/* Volet blanc : seul lui défile sur grand écran (le volet marine et le logo restent visibles) */}
        <section className="no-scrollbar flex flex-1 flex-col bg-white px-5 py-6 sm:px-8 sm:py-8 md:overflow-y-auto md:overscroll-contain md:px-10 md:py-9">
          {!proRegisteredModal?.isOpen && (
            <div className="hidden pr-8 md:block">
              <h2 className="font-display text-[24px] font-extrabold text-navy-900">{panelTitle}</h2>
              <p className="mt-1 text-[14px] text-ink-600">
                {isRegisterMode
                  ? "Complétez vos coordonnées et choisissez votre code PIN à 4 chiffres."
                  : "Heureux de vous revoir ! Identifiez-vous avec votre numéro et votre code PIN."}
              </p>
            </div>
          )}

          {notice ? (
            <Notice tone="warning" className="mt-5">
              {notice}
            </Notice>
          ) : (
            getSession().isLoggedIn && !proRegisteredModal?.isOpen && <AuthSessionBanner onClose={onClose} />
          )}

          <div className="mt-6 flex-1 md:mt-7">
            {proRegisteredModal?.isOpen ? (
              <AuthProRegisteredModal
                {...proRegisteredModal}
                onClose={onClose}
                onSuccess={onSuccess}
                setProRegisteredModal={setProRegisteredModal}
              />
            ) : showRegister ? (
              <AuthRegisterForm
                // Rôle demandé à l'ouverture (ex. vendeur) : le formulaire repart avec ce rôle
                key={prefill.role ?? "register"}
                onSuccess={onSuccess}
                onClose={onClose}
                setError={setError}
                error={error}
                onShowProRegisteredModal={setProRegisteredModal}
                switchToLogin={() => switchMode(false)}
                prefill={prefill}
              />
            ) : (
              <AuthLoginForm
                onSuccess={onSuccess}
                onClose={onClose}
                key={prefill.phone ?? "login"}
                initialPhone={prefill.phone}
                switchToRegister={goRegister}
                onCreateAccount={
                  forceLoginOnly
                    ? undefined
                    : (phone) => {
                        if (phone) setPrefill((p) => ({ ...p, phone: toLocalPhone(phone) }));
                        switchMode(true);
                      }
                }
                setError={setError}
                error={error}
              />
            )}
          </div>
        </section>
      </div>
    </Dialog>
  );
};
