import React from "react";
import { ArrowRight, FileText, Sparkles, UserPlus } from "lucide-react";
import { isTabOpen, useSystemConfig } from "@/config/system-config";
import { useHomeSection } from "../../useHomeSection";
import { Button, IconTile, Reveal, RevealItem, cardClass } from "@/shared/ui";
import { PROBLEMS, SPACES, STEPS, VALUES, type SpaceAction } from "../../content";
import { Section } from "./Section";

/* ---------------- À quoi sert SEN AURA TECH ? ---------------- */

export const HomeAbout: React.FC<{ onLearnMore: () => void }> = ({ onLearnMore }) => {
  const sec = useHomeSection("about");
  if (!sec.enabled) return null;
  return (
    <Section
      id="home-about-title"
      title={sec.title || "À quoi sert SEN AURA TECH ?"}
      subtitle={
        sec.subtitle ||
        "Plus qu'une entreprise tech : un écosystème sénégalais où l'on fait réaliser ses projets, où l'on se forme, où l'on vend et où l'on trouve des professionnels certifiés, avec des paiements sûrs et des preuves vérifiables."
      }
    >
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <li
              key={v}
              className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3.5 py-1.5 text-[13px] font-semibold text-navy-900"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" /> {v}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onLearnMore}
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 hover:text-gold-700"
        >
          En savoir plus sur nous <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </Reveal>
    </Section>
  );
};

/* ---------------- Comment ça marche ? ---------------- */

export const HomeSteps: React.FC<{ onRegister: () => void; onQuote: () => void }> = ({ onRegister, onQuote }) => {
  const sec = useHomeSection("steps");
  const quotesOpen = useSystemConfig().modules?.quotes !== false;
  if (!sec.enabled) return null;
  return (
    <Section
      id="home-steps-title"
      title={sec.title || "Comment ça marche ?"}
      subtitle={sec.subtitle || "Quatre étapes pour démarrer, sans déplacement ni paperasse."}
      tinted
    >
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <RevealItem key={s.title} index={i} className={`${cardClass} relative p-5 sm:p-6`}>
            <span
              className="absolute right-4 top-4 font-display text-[28px] font-extrabold leading-none text-navy-100"
              aria-hidden="true"
            >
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
        {quotesOpen && (
          <Button variant="outline" size="lg" icon={<FileText className="h-5 w-5" />} onClick={onQuote}>
            Demander un devis
          </Button>
        )}
      </Reveal>
    </Section>
  );
};

/* ---------------- Un espace pour chaque profil ---------------- */

export const HomeSpaces: React.FC<{ onAction: (action: SpaceAction) => void }> = ({ onAction }) => {
  const sec = useHomeSection("spaces");
  const config = useSystemConfig();
  const spaces = SPACES.filter((s) => s.action === "register" || isTabOpen(config, s.action));
  if (!sec.enabled) return null;
  return (
    <Section
      id="home-spaces-title"
      title={sec.title || "Un espace pour chaque profil"}
      subtitle={
        sec.subtitle ||
        "Client, professionnel, vendeur, formateur, ambassadeur ou partenaire : chacun dispose de son tableau de bord et ne voit que ses propres données."
      }
    >
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {spaces.map((s, i) => (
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
                  {s.cta}{" "}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </span>
            </button>
          </RevealItem>
        ))}
      </ul>
    </Section>
  );
};
