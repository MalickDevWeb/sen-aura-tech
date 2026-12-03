/**
 * Gabarit unique des pages de pôle (Solutions Numériques, Infrastructures Tech, Conseil & Ingénierie).
 * Toutes les différences entre pôles viennent des données de poles.ts.
 */
import React, { useState } from "react";
import Image from "next/image";
import { ArrowRight, CheckCircle2, FileText, Headset, Phone } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  Button,
  Chips,
  Container,
  CtaBand,
  MOTION_EASE,
  PageHero,
  Reveal,
  RevealItem,
  SectionHeading,
  buttonClass,
  cardClass,
} from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { PoleEstimator } from "./PoleEstimator";
import type { PoleData } from "./poles";

/** Bouton contour clair, posé sur fond marine. */
const onNavyButton =
  "inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-on-strong/40 px-6 text-[14.5px] font-semibold text-on-strong transition-colors hover:bg-on-strong/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500";

/**
 * Carte d'offre animée : au survol elle se soulève, l'icône bascule en marine avec un léger rebond, un reflet
 * lumineux traverse la carte et la flèche glisse. Un clic ouvre la demande de devis préremplie.
 */
const OfferCard: React.FC<{ icon: React.ElementType; title: string; text: string; onClick: () => void }> = ({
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

export const PolePage: React.FC<{ data: PoleData }> = ({ data }) => {
  const { navigate, openQuote, currency } = useSiteNav();
  const [estimatorId, setEstimatorId] = useState(data.estimators[0]?.id ?? "");
  const estimator = data.estimators.find((e) => e.id === estimatorId) ?? data.estimators[0];
  const quote = (title?: string) => openQuote(data.pole, title);
  const scrollToEstimator = () =>
    document.getElementById("estimation")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <PageHero
        title={data.hero.title}
        subtitle={
          <>
            <span className="block font-bold text-on-strong">{data.hero.tagline}</span>
            <span className="mt-2 block">{data.hero.text}</span>
          </>
        }
        image={data.hero.image}
        breadcrumb={[
          { label: "Accueil", tab: "home" },
          { label: "Nos Services", tab: "services" },
          { label: data.name },
        ]}
        onNavigate={navigate}
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => quote()}>
            Demander un devis
          </Button>
          {estimator && (
            <button type="button" onClick={scrollToEstimator} className={onNavyButton}>
              {data.estimatorSection.button}
            </button>
          )}
        </div>
      </PageHero>

      {/* Offres : un clic = demande de devis préremplie */}
      <Container className="py-12 lg:py-16">
        <Reveal>
          <SectionHeading title={data.offers.title} subtitle={data.offers.subtitle} />
        </Reveal>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {data.offers.items.map(({ icon: Icon, title, text }, i) => (
            <RevealItem key={title} index={i} style={{ perspective: 900 }}>
              <OfferCard icon={Icon} title={title} text={text} onClick={() => quote(title)} />
            </RevealItem>
          ))}
        </ul>

        {/* Pourquoi nous choisir */}
        <section
          className="relative mt-12 overflow-hidden rounded-[20px] bg-navy-900 lg:mt-16"
          aria-labelledby="why-title"
        >
          <div className="absolute inset-y-0 right-0 hidden w-[45%] md:block">
            <Image src={data.why.image} alt="" fill sizes="45vw" className="object-cover" />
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
              {data.why.items.map((w) => (
                <li key={w} className="flex items-center gap-3 text-[15px] text-on-strong/90">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-500" aria-hidden="true" />
                  {w}
                </li>
              ))}
            </ul>
            <div>
              <Button
                variant="secondary"
                iconRight={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate("contact")}
              >
                Nous contacter
              </Button>
            </div>
          </div>
        </section>
      </Container>

      {/* Liste complète des prestations */}
      <section className="bg-ink-50 py-12 lg:py-16">
        <Container>
          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl shadow-card">
              <Image
                src={data.expertise.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 600px, 100vw"
                className="object-cover"
              />
            </div>
            <div>
              <SectionHeading align="left" title={data.expertise.title} subtitle={data.expertise.subtitle} />
              <span aria-hidden="true" className="mt-3 block h-1 w-14 rounded-full bg-gold-500" />
              <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {data.expertise.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[14.5px] text-navy-900">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button variant="secondary" iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => quote()}>
                  Demander un devis
                </Button>
                {data.related.map((r) => (
                  <button
                    key={r.tab}
                    type="button"
                    onClick={() => navigate(r.tab)}
                    className={buttonClass("outline", "md")}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Simulateur(s) */}
      {estimator && (
        <section id="estimation" className="scroll-mt-24">
          <Container className="py-12 lg:py-16">
            <SectionHeading title={data.estimatorSection.title} subtitle={data.estimatorSection.subtitle} />
            {data.estimators.length > 1 && (
              <Chips
                className="mt-6 justify-center"
                items={data.estimators.map((e) => ({ id: e.id, label: e.label }))}
                value={estimator.id}
                onChange={setEstimatorId}
              />
            )}
            <div className="mt-8">
              <PoleEstimator key={estimator.id} estimator={estimator} currency={currency} onQuote={quote} />
            </div>
          </Container>
        </section>
      )}

      <Container className="pb-14 lg:pb-20">
        <CtaBand
          icon={<Headset className="h-6 w-6" />}
          title="Parlez à nos experts"
          text="Obtenez un devis personnalisé, gratuit et sans engagement."
          action={
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" icon={<FileText className="h-4 w-4" />} onClick={() => quote()}>
                Demander un devis
              </Button>
              <button type="button" onClick={() => navigate("contact")} className={onNavyButton}>
                <Phone className="h-4 w-4" /> Nous contacter
              </button>
            </div>
          }
        />
      </Container>
    </>
  );
};
