/** Pages de pôle : bloc « Pourquoi choisir SEN AURA TECH ? » (fond marine, image à droite). */
import React from "react";
import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/shared/ui";
import type { PoleData } from "../poles";

export const PoleWhySection: React.FC<{ why: PoleData["why"]; onContact: () => void }> = ({ why, onContact }) => (
  <section className="relative mt-12 overflow-hidden rounded-[20px] bg-navy-900 lg:mt-16" aria-labelledby="why-title">
    <div className="absolute inset-y-0 right-0 hidden w-[45%] md:block">
      <Image src={why.image} alt="" fill sizes="45vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-navy-900 via-navy-900/60 to-navy-900/10" />
    </div>
    <div className="relative flex flex-col gap-6 px-6 py-8 sm:px-10 md:max-w-[62%] lg:py-10">
      <h2
        id="why-title"
        className="font-display text-[22px] font-extrabold leading-tight text-on-strong lg:text-[26px]"
      >
        Pourquoi choisir SEN <span className="text-gold-500">AURA</span> TECH ?
      </h2>
      <ul className="grid gap-3 sm:grid-cols-1">
        {why.items.map((w) => (
          <li key={w} className="flex items-center gap-3 text-[15px] text-on-strong/90">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-500" aria-hidden="true" />
            {w}
          </li>
        ))}
      </ul>
      <div>
        <Button variant="secondary" iconRight={<ArrowRight className="h-4 w-4" />} onClick={onContact}>
          Nous contacter
        </Button>
      </div>
    </div>
  </section>
);
