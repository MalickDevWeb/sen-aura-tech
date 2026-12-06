/**
 * Accueil mobile — bloc marine « Gagner avec SEN AURA TECH » : 4 cartes en 2 × 2 :
 * devenir ambassadeur (candidature ouverte directement), ouvrir sa boutique (/vendre),
 * prestataire ou formateur (création de compte, rôle prestataire déjà choisi) et devenir partenaire
 * (formulaire avec création de compte). Un programme fermé dans le Pilotage n'apparaît pas.
 */
import React, { useState } from "react";
import { Handshake, Megaphone, Store, Wrench } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { pathForTab } from "@/shared/routes";
import { ModulePanel, signupIntent, useSiteNav } from "@/shared/shell";
import { ICON_STROKE } from "@/shared/ui";

const CARD = "flex min-h-[104px] flex-col gap-2 rounded-2xl p-3.5 text-left transition-colors";

export const HomeEarnBlock: React.FC = () => {
  const config = useSystemConfig();
  const { navigate, openAuth } = useSiteNav();
  const [partnerLoaded, setPartnerLoaded] = useState(false);
  const [partnerOpen, setPartnerOpen] = useState(false);

  const ambassadors = isModuleOn(config, "ambassadeurs");
  const shop = isModuleOn(config, "boutique");
  const partners = isModuleOn(config, "partenaires");

  // La page Ambassadeurs ouvre sa fenêtre de candidature (?candidature=1) dès son affichage
  const becomeAmbassador = () => {
    window.history.pushState({}, "", pathForTab("ambassadeur", { candidature: "1" }));
    navigate("ambassadeur");
  };
  const joinAsPro = () => {
    signupIntent.save("PROFESSIONAL");
    openAuth({ toDashboard: true });
  };
  const openPartner = () => {
    setPartnerLoaded(true);
    setPartnerOpen(true);
  };

  const count = Number(ambassadors) + Number(shop) + 1 + Number(partners);

  return (
    <section aria-labelledby="home-earn" className="rounded-[22px] bg-navy-900 p-[18px]">
      <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-gold-500">Revenus</p>
      <h2 id="home-earn" className="mt-1 text-[19px] font-extrabold leading-tight text-on-strong">
        Gagner avec SEN AURA TECH
      </h2>

      <div className={`mt-3.5 grid gap-2.5 ${count > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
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

        <button type="button" onClick={joinAsPro} className={`${CARD} bg-white hover:bg-ink-50`}>
          <Wrench className="h-6 w-6 text-navy-900" strokeWidth={ICON_STROKE} aria-hidden="true" />
          <span className="text-[15px] font-extrabold leading-tight text-navy-900">Prestataire ou formateur</span>
          <span className="mt-auto text-[12px] font-semibold text-gold-800">Rejoignez-nous →</span>
        </button>

        {partners && (
          <button type="button" onClick={openPartner} className={`${CARD} bg-white hover:bg-ink-50`}>
            <Handshake className="h-6 w-6 text-navy-900" strokeWidth={ICON_STROKE} aria-hidden="true" />
            <span className="text-[15px] font-extrabold leading-tight text-navy-900">Devenir partenaire</span>
            <span className="mt-auto text-[12px] font-semibold text-gold-800">Entreprise ou expert →</span>
          </button>
        )}
      </div>

      {partnerLoaded && (
        <ModulePanel id="partenaires.candidature" open={partnerOpen} onClose={() => setPartnerOpen(false)} />
      )}
    </section>
  );
};
