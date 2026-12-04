/**
 * Appel final « Devenir ambassadeur » : la vraie carte officielle en action (photo : une ambassadrice montre sa carte,
 * un commerçant scanne le QR code), puis le bouton de candidature.
 */
import React from "react";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/shared/ui";

const POINTS = ["Votre carte officielle avec QR code", "Jusqu'à 20 % de commission", "Retraits Wave & Orange Money"];

export const AmbassadorCta: React.FC<{ onApply: () => void }> = ({ onApply }) => (
  <section
    aria-labelledby="amb-cta"
    className="grid overflow-hidden rounded-[24px] bg-navy-900 shadow-raised lg:grid-cols-[1.15fr_1fr]"
  >
    <div className="relative aspect-[16/9] lg:aspect-auto lg:min-h-[380px]">
      <Image
        src="/images/pages/ambassadeurs-carte-qr.webp"
        alt="Une ambassadrice SEN AURA TECH en polo blanc montre sa carte officielle ; un commerçant scanne le QR code avec son téléphone."
        fill
        sizes="(min-width: 1024px) 640px, 100vw"
        className="object-cover object-[35%_center]"
      />
    </div>
    <div className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:py-12">
      <h2 id="amb-cta" className="font-display text-[26px] font-extrabold leading-tight text-on-strong lg:text-[32px]">
        Prêt à rejoindre <span className="text-gold-500">le réseau ?</span>
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-on-strong/80">
        La candidature prend quelques minutes et ne vous engage à rien.
      </p>
      <ul className="mt-5 space-y-2">
        {POINTS.map((p) => (
          <li key={p} className="flex items-center gap-2.5 text-[14.5px] font-medium text-on-strong">
            <Check className="h-4 w-4 shrink-0 text-gold-500" strokeWidth={2.6} aria-hidden="true" /> {p}
          </li>
        ))}
      </ul>
      <Button
        variant="secondary"
        size="lg"
        className="mt-7 self-start"
        onClick={onApply}
        iconRight={<ArrowRight className="h-4 w-4" />}
      >
        Devenir ambassadeur
      </Button>
    </div>
  </section>
);
