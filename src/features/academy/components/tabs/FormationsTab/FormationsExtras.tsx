/** Encarts sous le catalogue : vérification d'un certificat et formations pour les entreprises. */
import React from "react";
import { ArrowRight, BadgeCheck, Briefcase } from "lucide-react";
import { Button, Card } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CertificateVerifier } from "../../CertificateVerifier";

export const FormationsExtras: React.FC = () => {
  const { openQuote } = useSiteNav();
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card padding="lg" className="flex flex-col">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <BadgeCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-[17px] font-bold text-navy-900">Vérifier un certificat</h3>
            <p className="mt-0.5 text-[13.5px] text-ink-600">
              Saisissez le numéro inscrit sur le certificat SEN AURA Academy.
            </p>
          </div>
        </div>
        <div className="mt-5">
          <CertificateVerifier inputId="academy-verify-formations" inline />
        </div>
      </Card>

      <Card padding="lg" className="flex flex-col">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
            <Briefcase className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-[17px] font-bold text-navy-900">Formations pour les entreprises</h3>
            <p className="mt-0.5 text-[13.5px] text-ink-600">
              Programmes sur mesure pour vos équipes : dans vos locaux, en ligne ou en hybride.
            </p>
          </div>
        </div>
        <div className="mt-5">
          <Button
            variant="outline"
            onClick={() => openQuote("ACADEMY", "Formation intra-entreprise")}
            iconRight={<ArrowRight className="h-4 w-4" />}
          >
            Demander un programme
          </Button>
        </div>
      </Card>
    </div>
  );
};
