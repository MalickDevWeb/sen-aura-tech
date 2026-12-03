import React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowRight } from "lucide-react";
import type { TeamMemberItem } from "@/config/system-config";
import { MOTION_EASE, cardClass } from "@/shared/ui";
import { MemberPhoto, splitRole } from "./memberUi";

const EASE = MOTION_EASE;

/**
 * Carte animée d'un cofondateur : apparition en cascade au défilement, légère inclinaison 3D qui suit le pointeur,
 * zoom de la photo, filet or qui se dessine et voile marine au survol. Tout est désactivé si l'utilisateur
 * a demandé à réduire les animations.
 */
export const CofounderCard: React.FC<{
  member: TeamMemberItem;
  index: number;
  onOpen: () => void;
  wideOnMobile?: boolean;
}> = ({ member, index, onOpen, wideOnMobile }) => {
  const reduce = useReducedMotion();
  const { detail } = splitRole(member.role);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 180, damping: 18 });

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 8);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 8);
  };
  const resetTilt = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 48, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay: index * 0.14, ease: EASE }}
      style={{ perspective: 1000 }}
      className={wideOnMobile ? "col-span-2 md:col-span-1" : undefined}
    >
      <motion.button
        type="button"
        onClick={onOpen}
        onPointerMove={onPointerMove}
        onPointerLeave={resetTilt}
        aria-label={`Voir la présentation de ${member.name}`}
        initial="rest"
        animate="rest"
        whileHover={reduce ? undefined : "hover"}
        whileFocus={reduce ? undefined : "hover"}
        whileTap={reduce ? undefined : { scale: 0.98 }}
        variants={{ rest: { y: 0 }, hover: { y: -8 } }}
        transition={{ duration: 0.35, ease: EASE }}
        style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
        className={`${cardClass} group relative flex h-full w-full flex-col overflow-hidden text-left transition-shadow duration-300 hover:shadow-raised`}
      >
        {/* Carte seule sur sa ligne (mobile) : pleine largeur, photo moins haute */}
        <span
          className={`relative block overflow-hidden bg-ink-100 ${wideOnMobile ? "aspect-[4/3] md:aspect-[4/5]" : "aspect-[4/5]"}`}
        >
          <motion.span
            className="block h-full w-full"
            variants={{ rest: { scale: 1 }, hover: { scale: 1.07 } }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <MemberPhoto member={member} className="object-top" />
          </motion.span>
          {/* Voile marine + invitation au survol */}
          <motion.span
            aria-hidden="true"
            className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-navy-950/80 via-navy-950/10 to-transparent pb-5"
            variants={{ rest: { opacity: 0 }, hover: { opacity: 1 } }}
            transition={{ duration: 0.35 }}
          >
            <motion.span
              className="inline-flex items-center gap-1.5 rounded-full bg-gold-500 px-4 py-2 text-[13px] font-bold text-navy-950 shadow-raised"
              variants={{ rest: { y: 16, opacity: 0 }, hover: { y: 0, opacity: 1 } }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.05 }}
            >
              Découvrir son parcours <ArrowRight className="h-4 w-4" />
            </motion.span>
          </motion.span>
          {/* Filet or qui se dessine sous la photo */}
          <motion.span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-1 origin-left bg-gold-500"
            variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }}
            transition={{ duration: 0.45, ease: EASE }}
          />
        </span>
        <span className="flex flex-1 flex-col p-4">
          <span className="block text-[15px] font-bold text-navy-900">{member.name}</span>
          <span className="mt-0.5 block text-[13px] font-semibold text-gold-700">{detail}</span>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[12.5px] font-semibold text-navy-900 group-hover:text-gold-700">
            Voir la présentation
            <motion.span
              className="inline-flex"
              variants={{ rest: { x: 0 }, hover: { x: 5 } }}
              transition={{ duration: 0.3, ease: EASE }}
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.span>
          </span>
        </span>
      </motion.button>
    </motion.li>
  );
};
