import React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { openCofounder } from "../pages/CofounderProfilePage";
import { ArrowRight } from "lucide-react";
import { useSystemConfig, type TeamMemberItem } from "@/config/system-config";
import { MOTION_EASE, cardClass } from "@/shared/ui";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** Photo du membre ou initiales sur fond marine. */
const MemberPhoto: React.FC<{ member: TeamMemberItem; className?: string; textSize?: string }> = ({
  member,
  className = "",
  textSize = "text-[40px]",
}) =>
  member.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element -- URL libre saisie par l'administration (Cloudinary ou /images/team)
    <img
      src={member.avatar}
      alt={member.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`h-full w-full object-cover ${className || "object-top"}`}
    />
  ) : (
    <span
      className={`flex h-full w-full items-center justify-center bg-navy-900 font-display font-extrabold text-gold-500 ${textSize} ${className}`}
      aria-hidden="true"
    >
      {initials(member.name)}
    </span>
  );

/** Sépare « Cofondateur — Fonction » en deux lignes. */
const splitRole = (role: string) => {
  const [title, ...rest] = role.split(/\s+—\s+/);
  return { title: rest.length ? title : "", detail: rest.length ? rest.join(" — ") : role };
};

/** Titre dont le dernier mot est mis en or (« Notre Équipe »). */
const TitleWithAccent: React.FC<{ text: string }> = ({ text }) => {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  return (
    <>
      {words.slice(0, -1).join(" ")} <span className="text-gold-700">{words[words.length - 1]}</span>
    </>
  );
};

/** Équipe fondatrice — données de `leadership` dans la configuration système (modifiable dans l'admin). */
const EASE = MOTION_EASE;

/**
 * Carte animée d'un cofondateur : apparition en cascade au défilement, légère inclinaison 3D qui suit le pointeur,
 * zoom de la photo, filet or qui se dessine et voile marine au survol. Tout est désactivé si l'utilisateur
 * a demandé à réduire les animations.
 */
const CofounderCard: React.FC<{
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
