/**
 * Accueil mobile — bloc marine « Gagner avec SEN AURA TECH » : devenir ambassadeur (candidature ouverte
 * directement), ouvrir sa boutique (page /vendre), et lien pour les prestataires et formateurs (création de
 * compte, rôle prestataire déjà choisi). Un programme fermé dans le Pilotage n'apparaît pas.
 */
import React from "react";
import { ArrowRight, Megaphone, Store } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { pathForTab } from "@/shared/routes";
import { signupIntent, useSiteNav } from "@/shared/shell";
import { ICON_STROKE } from "@/shared/ui";

const CARD = "flex min-h-[104px] flex-col gap-2 rounded-2xl p-3.5 text-left transition-colors";

export const HomeEarnBlock: React.FC = () => {
  const config = useSystemConfig();
  const { navigate, openAuth } = useSiteNav();
  const ambassadors = isModuleOn(config, "ambassadeurs");
  const shop = isModuleOn(config, "boutique");

  // La page Ambassadeurs ouvre sa fenêtre de candidature (?candidature=1) dès son affichage
  const becomeAmbassador = () => {
    window.history.pushState({}, "", pathForTab("ambassadeur", { candidature: "1" }));
    navigate("ambassadeur");
  };
  const joinAsPro = () => {
    signupIntent.save("PROFESSIONAL");
    openAuth({ toDashboard: true });
  };

  return (
    <section aria-labelledby="home-earn" className="rounded-[22px] bg-navy-900 p-[18px]">
      <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-gold-500">Revenus</p>
      <h2 id="home-earn" className="mt-1 text-[19px] font-extrabold leading-tight text-on-strong">
        Gagner avec SEN AURA TECH
      </h2>

      {(ambassadors || shop) && (
        <div className={`mt-3.5 grid gap-2.5 ${ambassadors && shop ? "grid-cols-2" : "grid-cols-1"}`}>
          {ambassadors && (
            <button type="button" onClick={becomeAmbassador} className={`${CARD} bg-gold-500 hover:bg-gold-400`}>
              <Megaphone className="h-6 w-6 text-navy-950" strokeWidth={ICON_STROKE} aria-hidden="true" />
              <span className="text-[15px] font-extrabold leading-tight text-navy-950">Devenir ambassadeur</span>
              <span className="mt-auto text-[12px] font-semibold text-navy-900">Commission sur vos clients →</span>
            </button>
          )}
          {shop && (
            <button type="button" onClick={() => navigate("vendre")} className={`${CARD} bg-white hover:bg-ink-50`}>
              <Store className="h-6 w-6 text-navy-900" strokeWidth={ICON_STROKE} aria-hidden="true" />
              <span className="text-[15px] font-extrabold leading-tight text-navy-900">Ouvrir ma boutique</span>
              <span className="mt-auto text-[12px] font-semibold text-gold-800">30 jours gratuits →</span>
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={joinAsPro}
        className="mt-2 flex min-h-11 w-full items-center gap-1.5 text-left text-[13px] text-navy-100"
      >
        Prestataire ou formateur ?
        <span className="inline-flex items-center gap-1 font-bold text-gold-400">
          Rejoignez-nous <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>
    </section>
  );
};
