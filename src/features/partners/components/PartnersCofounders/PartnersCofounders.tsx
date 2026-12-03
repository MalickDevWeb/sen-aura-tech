import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { openCofounder } from "../../pages/CofounderProfilePage";
import { useSystemConfig } from "@/config/system-config";
import { MOTION_EASE } from "@/shared/ui";
import { CofounderCard } from "./CofounderCard";
import { TitleWithAccent } from "./memberUi";

/** Équipe fondatrice — données de `leadership` dans la configuration système (modifiable dans l'admin). */
const EASE = MOTION_EASE;

export const PartnersCofounders: React.FC = () => {
  const { leadership } = useSystemConfig();
  const { navigate } = useSiteNav();
  const reduce = useReducedMotion();
  const members = (leadership?.items ?? [])
    .filter((m) => m.active !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  if (leadership?.enabled === false || members.length === 0) return null;

  return (
    <section aria-labelledby="eco-leadership">
      {/* En-tête : badge or, titre dont le dernier mot est en or, filet or */}
      <header className="mx-auto max-w-2xl text-center">
        {leadership.eyebrow && (
          <motion.span
            initial={reduce ? false : { opacity: 0, scale: 0.6 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="inline-flex rounded-full bg-gold-500 px-4 py-1.5 text-[13px] font-bold text-navy-950"
          >
            {leadership.eyebrow}
          </motion.span>
        )}
        <motion.h2
          id="eco-leadership"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
          className="mt-3 font-display text-[32px] font-extrabold leading-tight text-navy-900 sm:text-[40px]"
        >
          <TitleWithAccent text={leadership.title || "Notre Équipe"} />
        </motion.h2>
        {leadership.subtitle && (
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
            className="mt-2 text-[15.5px] font-medium text-navy-800"
          >
            {leadership.subtitle}
          </motion.p>
        )}
        <motion.span
          aria-hidden="true"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
          className="mx-auto mt-4 block h-1 w-20 origin-center rounded-full bg-gold-500"
        />
      </header>
      <ul
        className={`mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 ${members.length > 3 ? "lg:grid-cols-5" : "mx-auto max-w-4xl"}`}
      >
        {members.map((m, i) => (
          <CofounderCard
            key={m.id}
            member={m}
            index={i}
            onOpen={() => openCofounder(m.id, navigate)}
            wideOnMobile={members.length % 2 === 1 && i === members.length - 1}
          />
        ))}
      </ul>
    </section>
  );
};
