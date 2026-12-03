import React from "react";
import Image from "next/image";
import { MapPin } from "lucide-react";
import { Reveal } from "@/shared/ui";

/** Bandeau « Depuis le Sénégal, pour l'Afrique ». */
export const AboutLocationBanner: React.FC<{ city: string }> = ({ city }) => (
  <section aria-labelledby="about-location" className="relative overflow-hidden bg-navy-900">
    <Image
      src="/images/hero-dakar.webp"
      alt=""
      fill
      sizes="100vw"
      className="object-cover object-[70%_50%] opacity-35"
    />
    <div
      className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/80 to-navy-950/20"
      aria-hidden="true"
    />
    <Reveal className="relative mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
      <p className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3.5 py-1.5 text-[12.5px] font-bold text-navy-950">
        <MapPin className="h-4 w-4" aria-hidden="true" /> Basés à {city}, au Sénégal
      </p>
      <h2
        id="about-location"
        className="mt-4 max-w-2xl font-display text-[28px] font-extrabold leading-tight text-on-strong lg:text-[40px]"
      >
        Depuis le Sénégal, <span className="text-gold-500">pour l'Afrique.</span>
      </h2>
      <p className="mt-3 max-w-xl text-[15.5px] leading-relaxed text-on-strong/80">
        Des solutions pensées à partir des réalités du terrain : connexion, énergie, paiement mobile, langues et usages
        locaux.
      </p>
    </Reveal>
  </section>
);
