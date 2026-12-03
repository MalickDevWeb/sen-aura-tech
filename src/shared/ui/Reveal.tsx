/**
 * Apparition animée au défilement (motion design), partagée par toutes les grilles de cartes :
 *   <ul>{items.map((it, i) => <RevealItem key={it.id} index={i}>…</RevealItem>)}</ul>
 * Respecte « réduire les animations » du système : le contenu s'affiche alors directement.
 */
import React from "react";
import { motion, useReducedMotion } from "motion/react";

/** Courbe d'animation commune (sortie douce). */
export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  /** Rang dans la grille : décale l'apparition (effet cascade) */
  index?: number;
  /** Écart entre deux éléments (s) */
  stagger?: number;
  /** Décalage vertical de départ (px) */
  distance?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/** Élément de liste qui apparaît en glissant vers le haut, en cascade avec ses voisins. */
export const RevealItem: React.FC<RevealProps> = ({
  index = 0,
  stagger = 0.1,
  distance = 40,
  className,
  style,
  children,
}) => {
  const reduce = useReducedMotion();
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: distance, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay: Math.min(index, 8) * stagger, ease: MOTION_EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.li>
  );
};

/** Bloc (titre, sous-titre…) qui apparaît en fondu ascendant. */
export const Reveal: React.FC<RevealProps> = ({ index = 0, stagger = 0.1, distance = 20, className, children }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: index * stagger, ease: MOTION_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
