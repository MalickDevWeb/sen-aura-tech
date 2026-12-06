/**
 * Accueil MOBILE ET TABLETTE (< lg) — « mode application » : actions principales, bloc « Gagner », quelques
 * produits et quelques pros (vraies données, prêtées par la Boutique et la Marketplace), puis la confiance.
 * Sur ordinateur ce bloc n'existe pas : l'accueil complet reste inchangé.
 */
import React from "react";
import { ArrowRight, BadgeCheck, ReceiptText, Smartphone } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { BELOW_LG, useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { ModulePanel, useSiteNav } from "@/shared/shell";
import { ICON_STROKE, cardClass } from "@/shared/ui";
import { HomeOrderBanner } from "./HomeOrderBanner";
import { HomeQuickActions } from "./HomeQuickActions";
import { HomeEarnBlock } from "./HomeEarnBlock";

const TRUST = [
  { icon: BadgeCheck, text: "Professionnels vérifiés par notre équipe" },
  { icon: Smartphone, text: "Paiement Wave ou Orange Money" },
  { icon: ReceiptText, text: "Facture officielle, vérifiable par QR code" },
];

interface HomeMobileAppProps {
  quotesOpen: boolean;
  onQuote: () => void;
}

export const HomeMobileApp: React.FC<HomeMobileAppProps> = ({ quotesOpen, onQuote }) => {
  const config = useSystemConfig();
  const { navigate } = useSiteNav();
  // Produits et pros chargés seulement sur mobile (l'ordinateur ne télécharge rien de plus)
  const mobile = useMediaQuery(BELOW_LG);

  return (
    <div className="mx-auto max-w-[640px] px-4 pb-8 pt-5 sm:px-6 lg:hidden">
      <HomeOrderBanner />
      <HomeQuickActions quotesOpen={quotesOpen} onQuote={onQuote} />

      <div className="mt-6">
        <HomeEarnBlock />
      </div>

      {mobile && isModuleOn(config, "boutique") && (
        <div className="mt-7 empty:hidden">
          <ModulePanel id="shop.apercu-accueil" />
        </div>
      )}
      {mobile && isModuleOn(config, "marketplace") && (
        <div className="mt-6 empty:hidden">
          <ModulePanel id="marketplace.apercu-accueil" />
        </div>
      )}

      <ul aria-label="Nos engagements" className={`${cardClass} mt-7 divide-y divide-ink-100 px-4`}>
        {TRUST.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3 py-3 text-[14px] text-ink-800">
            <Icon className="h-5 w-5 shrink-0 text-success-500" strokeWidth={ICON_STROKE} aria-hidden="true" />
            {text}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => navigate("a_propos")}
        className="mt-2 flex min-h-11 items-center gap-1.5 text-[13px] text-ink-600"
      >
        Qui sommes-nous ?
        <span className="inline-flex items-center gap-1 font-bold text-navy-900">
          À propos <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
};
