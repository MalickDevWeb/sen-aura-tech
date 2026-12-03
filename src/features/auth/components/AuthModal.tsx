import React, { useState, useEffect } from "react";
import { SatLogo } from "@/shared/layouts/public/SatLogo";
import Image from "next/image";
import { LogOut, ShieldCheck, UserCheck } from "lucide-react";
import { store } from "@/shared/state/store";
import { UserRole } from "@/services/api/contracts";
import { Dialog } from "@/shared/overlays/Dialog";
import { Button } from "@/shared/ui/Button";
import { AuthLoginForm } from "./AuthLoginForm";
import { AuthRegisterForm } from "./AuthRegisterForm";
import { AuthProRegisteredModal } from "./AuthProRegisteredModal";
import { type AuthPrefill, toLocalPhone } from "./authPrefill";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  forceLoginOnly?: boolean;
}

type ProRegisteredState = {
  isOpen: boolean;
  phone: string;
  fullName: string;
  role: UserRole;
  isTrial: boolean;
} | null;

/** Logotype SEN AURA TECH sur fond marine. */
const BrandMark: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <SatLogo tone="light" priority className={compact ? "h-7 w-auto" : "h-9 w-auto"} />
);

/**
 * Fenêtre de connexion / création de compte.
 * Rendue dans le Dialog partagé (système de fenêtres unique) : volet marine à gauche
 * (desktop), formulaire à droite ; en mobile, feuille pleine hauteur avec bandeau marine.
 */
export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, forceLoginOnly = false }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  // Ce qui a déjà été saisi (demande de devis, champ téléphone de la connexion) : jamais redemandé
  const [prefill, setPrefill] = useState<AuthPrefill>({});
  useEffect(() => {
    if (!isOpen) {
      setPrefill({}); // le PIN éventuel ne survit pas à la fermeture
      return;
    }
    const draft = store.getQuoteDraft();
    setPrefill({
      fullName: draft?.userName || undefined,
      phone: draft?.userPhone ? toLocalPhone(draft.userPhone) : undefined,
      email: draft?.userEmail || undefined,
    });
  }, [isOpen]);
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
        {/* Volet marine — desktop */}
        <aside className="relative hidden flex-col overflow-hidden bg-navy-900 text-on-strong md:flex">
          <div className="relative z-10 flex flex-col gap-8 p-8 lg:p-10">
            <BrandMark />
            <div>
              <p className="font-display text-[26px] font-extrabold leading-tight lg:text-[30px]">
                {isRegisterMode ? (
                  <>
                    Rejoignez <span className="text-gold-500">SEN AURA TECH</span>
                  </>
                ) : (
                  <>
                    Connectez-vous à <span className="text-gold-500">votre espace</span>
                  </>
                )}
              </p>
              <p className="mt-3 max-w-[300px] text-[14.5px] leading-relaxed text-on-strong/75">
                {isRegisterMode
                  ? "Un seul compte pour vos devis, commandes, formations et services."
                  : "Accédez à vos services et gérez votre compte en toute sécurité."}
              </p>
            </div>
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-on-strong/80">
              <ShieldCheck className="h-4 w-4 text-gold-500" aria-hidden="true" />
              Accès protégé par code PIN personnel
            </p>
          </div>
          <div className="relative mt-auto h-56 w-full lg:h-64" aria-hidden="true">
            <Image
              src="/images/hero-dakar.webp"
              alt=""
              fill
              sizes="400px"
              className="object-cover object-center opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-navy-900 via-navy-900/40 to-navy-900/10" />
          </div>
        </aside>

        {/* Bandeau marine — mobile */}
        <header className="relative shrink-0 rounded-t-3xl bg-navy-900 px-5 pb-6 pt-5 text-on-strong md:hidden">
          {/* Pastille claire derrière le bouton « Fermer » du Dialog (lisible sur marine) */}
          <span
            className="pointer-events-none absolute right-3 top-3 h-9 w-9 rounded-full bg-on-strong"
            aria-hidden="true"
          />
          <BrandMark compact />
          <h2 className="mt-5 font-display text-[24px] font-extrabold leading-tight">{panelTitle}</h2>
          <p className="mt-1 text-[13.5px] text-on-strong/75">Accédez à vos services en toute sécurité.</p>
        </header>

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

          {store.isLoggedIn && !proRegisteredModal?.isOpen && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-ink-200 bg-ink-50 p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-900">
                  <UserCheck className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-semibold text-navy-900">{store.currentUser.fullName}</p>
                  <p className="truncate text-[12px] text-ink-600">
                    {store.currentUser.role} • {store.currentUser.phone}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                className="shrink-0"
                onClick={() => {
                  store.logout();
                  onClose();
                }}
              >
                Déconnexion
              </Button>
            </div>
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
