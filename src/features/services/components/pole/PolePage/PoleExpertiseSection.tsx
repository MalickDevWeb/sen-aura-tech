/** Pages de pôle : liste complète des prestations, avec image et liens vers les pages liées. */
import React from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button, Container, SectionHeading, buttonClass } from "@/shared/ui";
import { SiteVisualImage } from "@/shared/components/SiteVisualImage";
import type { PoleData } from "../poles";

export const PoleExpertiseSection: React.FC<{
  data: PoleData;
  onQuote: () => void;
  onNavigate: (tab: PoleData["related"][number]["tab"]) => void;
}> = ({ data, onQuote, onNavigate }) => (
  <section className="bg-ink-50 py-12 lg:py-16">
    <Container>
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl shadow-card">
          <SiteVisualImage
            slot={data.expertise.imageSlot}
            fallback={data.expertise.image}
            sizes="(min-width: 1024px) 600px, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <SectionHeading align="left" title={data.expertise.title} subtitle={data.expertise.subtitle} />
          <span aria-hidden="true" className="mt-3 block h-1 w-14 rounded-full bg-gold-500" />
          <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {data.expertise.items.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[14.5px] text-navy-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button variant="secondary" iconRight={<ArrowRight className="h-4 w-4" />} onClick={onQuote}>
              Demander un devis
            </Button>
            {data.related.map((r) => (
              <button
                key={r.tab}
                type="button"
                onClick={() => onNavigate(r.tab)}
                className={buttonClass("outline", "md")}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Container>
  </section>
);
