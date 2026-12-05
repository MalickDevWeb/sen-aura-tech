import React from "react";
import { Container, PageHero } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { useSystemConfig } from "@/config/system-config";
import { TITLES, type LegalKind } from "./titles";
import { Confidentialite } from "./Confidentialite";
import { MentionsLegales } from "./PrivacyAndNotice";
import { ConditionsGenerales } from "./ConditionsGenerales";

export const LegalPage: React.FC<{ kind: LegalKind }> = ({ kind }) => {
  const { navigate } = useSiteNav();
  const config = useSystemConfig();
  return (
    <>
      <PageHero
        title={TITLES[kind]}
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: TITLES[kind] }]}
        onNavigate={navigate}
      />
      <Container className="py-12 lg:py-16">
        <article className="mx-auto max-w-3xl space-y-8">
          {kind === "mentions_legales" && <MentionsLegales c={config} />}
          {kind === "confidentialite" && <Confidentialite c={config} />}
          {kind === "conditions_generales" && <ConditionsGenerales c={config} />}
          <p className="border-t border-ink-100 pt-4 text-[13px] text-ink-500">
            Autres documents :{" "}
            {(Object.keys(TITLES) as LegalKind[])
              .filter((k) => k !== kind)
              .map((k, i) => (
                <React.Fragment key={k}>
                  {i > 0 && " · "}
                  <button
                    type="button"
                    onClick={() => navigate(k)}
                    className="font-semibold text-navy-900 underline-offset-2 hover:underline"
                  >
                    {TITLES[k]}
                  </button>
                </React.Fragment>
              ))}
          </p>
        </article>
      </Container>
    </>
  );
};
