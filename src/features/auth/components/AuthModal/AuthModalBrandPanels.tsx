import React from "react";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { SatLogo } from "@/shared/layouts/public/SatLogo";

/** Logotype SEN AURA TECH sur fond marine. */
const BrandMark: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <SatLogo tone="light" priority className={compact ? "h-7 w-auto" : "h-9 w-auto"} />
);

/** Volet marine (desktop) et bandeau marine (mobile) de la fenêtre de connexion. */
export const AuthModalBrandPanels: React.FC<{ isRegisterMode: boolean; panelTitle: string }> = ({
  isRegisterMode,
  panelTitle,
}) => (
  <>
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
  </>
);
