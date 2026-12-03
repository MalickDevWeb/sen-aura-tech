import React from "react";
import { Reveal, SectionHeading } from "@/shared/ui";

/** Section commune de l'accueil : titre animé, fond teinté en option. */
export const Section: React.FC<{
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  tinted?: boolean;
  children: React.ReactNode;
}> = ({ id, title, subtitle, tinted, children }) => (
  <section aria-labelledby={id} className={tinted ? "mt-16 bg-ink-50 py-14 lg:mt-20 lg:py-16" : "mt-16 lg:mt-20"}>
    <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
      <Reveal>
        <SectionHeading title={<span id={id}>{title}</span>} subtitle={subtitle} />
      </Reveal>
      {children}
    </div>
  </section>
);
