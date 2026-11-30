import React from "react";
import { Code, GraduationCap, Laptop, Settings, ShieldCheck, ShoppingCart, Users } from "lucide-react";

export interface HomeServiceItem {
  label: React.ReactNode;
  icon: React.ReactNode;
  onSelect: () => void;
}

const ICON = "h-10 w-10 lg:h-12 lg:w-12";

/** Icônes pleines marine, comme sur la maquette. */
export const ServiceIcons = {
  solutions: (
    <span className={`relative inline-flex items-center justify-center ${ICON}`}>
      <Laptop className="h-full w-full" strokeWidth={2.2} />
      <Code className="absolute top-[28%] h-[30%] w-[30%]" strokeWidth={2.8} />
    </span>
  ),
  infrastructures: <ShieldCheck className={`${ICON} fill-current [&_path:last-child]:stroke-white`} strokeWidth={1.8} />,
  conseil: <Settings className={`${ICON} fill-current [&_circle]:fill-ink-100`} strokeWidth={1.5} />,
  academy: <GraduationCap className={`${ICON} fill-current`} strokeWidth={1.6} />,
  marketplace: <Users className={`${ICON} fill-current`} strokeWidth={1.6} />,
  boutique: <ShoppingCart className={ICON} strokeWidth={2.4} />,
};

export const HomeServices: React.FC<{ items: HomeServiceItem[] }> = ({ items }) => (
  <section id="services" className="scroll-mt-24 mx-auto max-w-[1240px] px-5 sm:px-8 pt-10 lg:pt-12">
    <div className="text-center">
      <h2 className="font-display text-[26px] lg:text-[32px] font-extrabold tracking-[-0.01em] text-navy-900">Nos Services</h2>
      <p className="mt-1 text-[15px] lg:text-[17px] font-medium text-navy-900/70">Une gamme complète de solutions pour réussir</p>
    </div>

    <ul className="mt-6 lg:mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 lg:gap-4">
      {items.map((item, i) => (
        <li key={i}>
          <button
            type="button"
            onClick={item.onSelect}
            className="group flex h-[124px] lg:h-[136px] w-full flex-col items-center justify-center gap-3 rounded-[18px] bg-ink-100 px-3 text-navy-900 transition-all hover:-translate-y-0.5 hover:shadow-card focus-visible:shadow-card"
          >
            <span className="transition-transform group-hover:scale-105">{item.icon}</span>
            <span className="text-center text-[14px] lg:text-[15px] font-bold leading-tight">{item.label}</span>
          </button>
        </li>
      ))}
    </ul>
  </section>
);
