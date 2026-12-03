import React from "react";
import { ArrowLeft, LayoutGrid } from "lucide-react";
import { Button, Container } from "@/shared/ui";
import { SatLogoMark } from "@/shared/layouts/public/SatLogo";
import { useSiteNav } from "@/shared/state/SiteNavContext";

/** Page 404 du site public. */
export const NotFoundPage: React.FC<{ onNavigateHome?: () => void }> = ({ onNavigateHome }) => {
  const { navigate } = useSiteNav();
  const goHome = onNavigateHome ?? (() => navigate("home"));

  return (
    <Container className="flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <SatLogoMark className="h-16 w-auto" />
      <p className="mt-8 font-display text-[72px] font-extrabold leading-none tracking-[-0.03em] text-navy-900 sm:text-[96px]">
        4<span className="text-gold-500">0</span>4
      </p>
      <h1 className="mt-4 text-[22px] font-extrabold text-navy-900 sm:text-[26px]">Page introuvable</h1>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-600">
        La page que vous cherchez n'existe pas ou a été déplacée. Revenez à l'accueil ou découvrez nos services.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button size="lg" icon={<ArrowLeft className="h-5 w-5" />} onClick={goHome}>
          Retour à l'accueil
        </Button>
        <Button
          variant="outline"
          size="lg"
          icon={<LayoutGrid className="h-5 w-5" />}
          onClick={() => navigate("services")}
        >
          Nos services
        </Button>
      </div>
    </Container>
  );
};
