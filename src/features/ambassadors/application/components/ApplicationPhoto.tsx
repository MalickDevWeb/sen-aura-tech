/** Photo d'accueil de la candidature (étape 1) : des ambassadeurs SEN AURA TECH en action, carte officielle en main. */
import React from "react";
import Image from "next/image";

export const ApplicationPhoto: React.FC = () => (
  <div className="relative mb-5 aspect-[3/1] overflow-hidden rounded-2xl">
    <Image
      src="/images/pages/ambassadeurs-dakar.webp"
      alt=""
      fill
      sizes="(min-width: 768px) 640px, 100vw"
      className="object-cover object-[50%_28%]"
    />
  </div>
);
