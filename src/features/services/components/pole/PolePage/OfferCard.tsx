/** Pages de pôle : carte d'offre animée (survol, reflet, flèche). */
import React from "react";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASE, cardClass } from "@/shared/ui";

/**
 * Carte d'offre animée : au survol elle se soulève, l'icône bascule en marine avec un léger rebond, un reflet
 * lumineux traverse la carte et la flèche glisse. Un clic ouvre la demande de devis préremplie.
 */
export const OfferCard: React.FC<{ icon: React.ElementType; title: string; text: string; onClick: () => void }> = ({
  icon: Icon,
  title,
  text,
  onClick,
}) => {
  const reduce = useReducedMotion();
  const hover = reduce ? undefined : "hover";
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial="rest"
      animate="rest"
      whileHover={hover}
      whileFocus={hover}
      whileTap={reduce ? undefined : { scale: 0.98 }}
      variants={{ rest: { y: 0, rotateX: 0 }, hover: { y: -6, rotateX: 4 } }}
      transition={{ duration: 0.35, ease: MOTION_EASE }}
      className={`${cardClass} group relative flex h-full w-full flex-col items-center overflow-hidden p-4 text-center transition-[border-color,box-shadow] duration-300 hover:border-gold-300 hover:shadow-raised sm:p-6`}
    >
      {/* Reflet lumineux qui traverse la carte */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-gold-500/15 to-transparent"
        variants={{ rest: { x: "0%", opacity: 0 }, hover: { x: "320%", opacity: 1 } }}
        transition={{ duration: 0.9, ease: MOTION_EASE }}
      />
      <motion.span
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-900 transition-colors duration-300 group-hover:bg-navy-900 group-hover:text-gold-500 sm:h-14 sm:w-14"
        variants={{ rest: { scale: 1, rotate: 0 }, hover: { scale: 1.12, rotate: -6 } }}
        transition={{ type: "spring", stiffness: 320, damping: 14 }}
      >
        <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={1.8} aria-hidden="true" />
      </motion.span>
      <span className="relative mt-3 flex min-w-0 flex-1 flex-col sm:mt-4">
        <span className="text-[14.5px] font-bold leading-snug text-navy-900 sm:text-[16.5px]">{title}</span>
        <span className="mt-1 hidden text-[13.5px] leading-relaxed text-ink-600 sm:block">{text}</span>
        <span className="mt-auto inline-flex items-center justify-center gap-1 pt-3 text-[12.5px] font-semibold text-gold-700 sm:text-[13px]">
          Demander un devis
          <motion.span
            className="inline-flex"
            variants={{ rest: { x: 0 }, hover: { x: 5 } }}
            transition={{ duration: 0.3, ease: MOTION_EASE }}
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.span>
        </span>
      </span>
      {/* Filet or qui se dessine en bas de la carte */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 origin-center bg-gold-500"
        variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }}
        transition={{ duration: 0.45, ease: MOTION_EASE }}
      />
    </motion.button>
  );
};
