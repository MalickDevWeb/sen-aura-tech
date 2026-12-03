import React, { useEffect, useState } from "react";
import { BadgeCheck, Handshake, MapPin, Sparkles } from "lucide-react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { RevealItem } from "@/shared/ui";
import type { AmbassadorPublicCardDTO } from "@/services/api/contract/domains/ambassadors";
import { ambassadorsApi } from "@/services/api/endpoints/ambassadors";

/* ---------------- Navigation interne (section en cours mise en avant) ---------------- */

export const EcosystemNav: React.FC<{ items: { id: string; label: string }[] }> = ({ items }) => {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    items.forEach((it) => {
      const el = document.getElementById(it.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [items]);
  return (
    <nav
      aria-label="Sections de la page"
      className="no-scrollbar sticky top-[72px] z-20 -mx-4 overflow-x-auto border-b border-ink-100 bg-white px-4 py-2.5 shadow-card sm:mx-0 sm:rounded-2xl sm:border"
    >
      <ul className="mx-auto flex w-max gap-1.5">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              aria-current={active === it.id ? "location" : undefined}
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold transition-colors ${
                active === it.id ? "bg-navy-900 text-on-strong" : "text-navy-900 hover:bg-gold-50 hover:text-gold-700"
              }`}
            >
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

/* ---------------- Chiffres du réseau (données réelles uniquement) ---------------- */

export const EcosystemStats: React.FC = () => {
  const config = useSystemConfig();
  const [amb, setAmb] = useState<AmbassadorPublicCardDTO[]>([]);
  useEffect(() => {
    if (isModuleOn(config, "ambassadeurs"))
      void ambassadorsApi.directory().then((r) => r.ok && setAmb(r.data?.ambassadors || []));
  }, [config]);
  const partners = (config.ecosystem?.partners || []).filter((p) => p.active !== false && p.name?.trim()).length;
  const cities = new Set(amb.map((a) => a.city).filter(Boolean)).size;
  const stats = [
    { value: partners, label: partners > 1 ? "partenaires officiels" : "partenaire officiel", icon: Handshake },
    { value: amb.length, label: amb.length > 1 ? "ambassadeurs vérifiés" : "ambassadeur vérifié", icon: BadgeCheck },
    { value: cities, label: cities > 1 ? "villes couvertes" : "ville couverte", icon: MapPin },
    { value: 5, label: "façons de nous rejoindre", icon: Sparkles },
  ].filter((x) => x.value > 0);
  return (
    <ul className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">
      {stats.map((x, i) => {
        const Icon = x.icon;
        return (
          <RevealItem
            key={x.label}
            index={i}
            className="flex flex-col items-center gap-2 rounded-2xl bg-navy-900 px-2 py-4 text-center sm:flex-row sm:gap-3 sm:px-5 sm:text-left"
          >
            <Icon className="h-6 w-6 shrink-0 text-gold-500" aria-hidden="true" />
            <span>
              <span className="block font-display text-[24px] font-extrabold leading-none text-on-strong sm:text-[28px]">
                {x.value}
              </span>
              <span className="mt-1 block text-[11.5px] font-medium leading-tight text-navy-100 sm:text-[12.5px]">
                {x.label}
              </span>
            </span>
          </RevealItem>
        );
      })}
    </ul>
  );
};
