/**
 * Sections explicatives de l'accueil : à quoi sert la plateforme, comment commencer, un espace par profil,
 * pourquoi nous choisir, questions fréquentes. Textes : ../content.ts.
 */
import React from "react";
import { ArrowRight, ChevronDown, FileText, Sparkles, UserPlus } from "lucide-react";
import { Button, IconTile, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { FAQ, PROBLEMS, REASONS, SPACES, STEPS, VALUES, type SpaceAction } from "../content";

const Section: React.FC<{ id: string; title: React.ReactNode; subtitle?: React.ReactNode; tinted?: boolean; children: React.ReactNode }> = ({ id, title, subtitle, tinted, children }) => (
  <section aria-labelledby={id} className={tinted ? "mt-16 bg-ink-50 py-14 lg:mt-20 lg:py-16" : "mt-16 lg:mt-20"}>
    <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
      <Reveal>
        <SectionHeading title={<span id={id}>{title}</span>} subtitle={subtitle} />
      </Reveal>
      {children}
    </div>
  </section>
);

/* ---------------- À quoi sert SEN AURA TECH ? ---------------- */

export const HomeAbout: React.FC<{ onLearnMore: () => void }> = ({ onLearnMore }) => (
  <Section
    id="home-about-title"
    title="À quoi sert SEN AURA TECH ?"
    subtitle="Une plateforme sénégalaise qui réunit tout ce qu'il faut pour réussir sa transformation numérique : réaliser un projet, s'équiper, trouver un professionnel et se former."
  >
    <ul className="mt-8 grid gap-4 md:grid-cols-3">
      {PROBLEMS.map((p, i) => (
        <RevealItem key={p.need} index={i} className={`${cardClass} p-5 sm:p-6`}>
          <IconTile icon={p.icon} />
          <p className="mt-4 text-[12px] font-bold uppercase tracking-eyebrow text-gold-700">Votre besoin</p>
          <p className="text-[17px] font-bold text-navy-900">{p.need}</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-600">{p.answer}</p>
        </RevealItem>
      ))}
    </ul>
    <Reveal className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
      <ul className="flex flex-wrap justify-center gap-2" aria-label="Nos valeurs">
        {VALUES.map((v) => (
          <li key={v} className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3.5 py-1.5 text-[13px] font-semibold text-navy-900">
            <Sparkles className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" /> {v}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onLearnMore} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 hover:text-gold-700">
        En savoir plus sur nous <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </Reveal>
  </Section>
);

/* ---------------- Comment ça marche ? ---------------- */

export const HomeSteps: React.FC<{ onRegister: () => void; onQuote: () => void }> = ({ onRegister, onQuote }) => (
  <Section id="home-steps-title" title="Comment ça marche ?" subtitle="Quatre étapes pour démarrer, sans déplacement ni paperasse." tinted>
    <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((s, i) => (
        <RevealItem key={s.title} index={i} className={`${cardClass} relative p-5 sm:p-6`}>
          <span className="absolute right-4 top-4 font-display text-[28px] font-extrabold leading-none text-navy-100" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
          <IconTile icon={s.icon} tone="strong" />
          <p className="mt-4 text-[16.5px] font-bold text-navy-900">
            <span className="sr-only">Étape {i + 1} : </span>
            {s.title}
          </p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{s.text}</p>
        </RevealItem>
      ))}
    </ol>
    <Reveal className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
      <Button variant="secondary" size="lg" icon={<UserPlus className="h-5 w-5" />} onClick={onRegister}>
        Créer mon espace gratuit
      </Button>
      <Button variant="outline" size="lg" icon={<FileText className="h-5 w-5" />} onClick={onQuote}>
        Demander un devis
      </Button>
    </Reveal>
  </Section>
);

/* ---------------- Un espace pour chaque profil ---------------- */

export const HomeSpaces: React.FC<{ onAction: (action: SpaceAction) => void }> = ({ onAction }) => (
  <Section
    id="home-spaces-title"
    title="Un espace pour chaque profil"
    subtitle="Client, professionnel, vendeur, formateur, ambassadeur ou partenaire : chacun dispose de son tableau de bord et ne voit que ses propres données."
  >
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {SPACES.map((s, i) => (
        <RevealItem key={s.title} index={i}>
          <button
            type="button"
            onClick={() => onAction(s.action)}
            className={`${cardClass} group flex h-full w-full items-start gap-4 p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised`}
          >
            <IconTile icon={s.icon} />
            <span className="flex min-w-0 flex-1 flex-col self-stretch">
              <span className="text-[16.5px] font-bold text-navy-900">{s.title}</span>
              <span className="mt-1 text-[14px] leading-relaxed text-ink-600">{s.text}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[13.5px] font-semibold text-gold-700">
                {s.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </span>
          </button>
        </RevealItem>
      ))}
    </ul>
  </Section>
);

/* ---------------- Pourquoi SEN AURA TECH ? ---------------- */

export const HomeWhy: React.FC = () => (
  <Section id="home-why-title" title={<>Pourquoi choisir SEN <span className="text-gold-500">AURA</span> TECH ?</>} subtitle="Depuis le Sénégal, pour l'Afrique : des solutions pensées pour les réalités du terrain." tinted>
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {REASONS.map((r, i) => (
        <RevealItem key={r.title} index={i} className="flex flex-col items-center px-2 text-center">
          <IconTile icon={r.icon} size="lg" tone="strong" />
          <p className="mt-4 text-[16.5px] font-bold text-navy-900">{r.title}</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{r.text}</p>
        </RevealItem>
      ))}
    </ul>
  </Section>
);

/* ---------------- Questions fréquentes ---------------- */

export const HomeFaq: React.FC = () => (
  <Section id="home-faq-title" title="Questions fréquentes" subtitle="L'essentiel pour bien démarrer.">
    <ul className="mx-auto mt-8 max-w-3xl space-y-3">
      {FAQ.map((f, i) => (
        <RevealItem key={f.q} index={i} distance={16}>
          <details className={`${cardClass} group px-5 py-4 [&_summary::-webkit-details-marker]:hidden`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-bold text-navy-900">
              {f.q}
              <ChevronDown className="h-5 w-5 shrink-0 text-gold-600 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-600">{f.a}</p>
          </details>
        </RevealItem>
      ))}
    </ul>
  </Section>
);
