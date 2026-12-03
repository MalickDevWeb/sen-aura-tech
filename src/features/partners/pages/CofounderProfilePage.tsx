/**
 * Page de présentation d'un cofondateur (?tab=cofondateur&id=<id>) — données de `leadership` (modifiables dans l'admin).
 * Héros (photo, nom, sous-titre, présentation, citation), Parcours, Domaines d'expertise, Vision, chiffres clés, appel à l'action.
 */
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Cloud,
  Cpu,
  Eye,
  GraduationCap,
  Handshake,
  Laptop,
  Lightbulb,
  Linkedin,
  Mail,
  MessageCircle,
  Network,
  PlayCircle,
  Quote,
  Rocket,
  Settings2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  UserRound,
  Users,
} from "lucide-react";
import { useSystemConfig, type TeamMemberItem } from "@/config/system-config";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { buttonClass } from "@/shared/ui";
import { AfricaOutline } from "../components/AfricaOutline";
import { pathForTab } from "@/shared/routes";

/* ---------------- URL ---------------- */

export function cofounderHref(id: string): string {
  return pathForTab("cofondateur", { id });
}

/** Ouvre la page d'un cofondateur (URL partageable, bouton « retour » du navigateur). */
export function openCofounder(id: string, navigate: (tab: string) => void): void {
  window.history.pushState({}, "", cofounderHref(id));
  navigate("cofondateur");
  window.scrollTo({ top: 0, behavior: "auto" });
}

const idFromUrl = () => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("id"));

/* ---------------- Petits utilitaires d'affichage ---------------- */

const splitRole = (role: string) => {
  const [title, ...rest] = role.split(/\s+—\s+/);
  return { title: rest.length ? title : "Co-fondateur", detail: rest.length ? rest.join(" — ") : role };
};

/** « Prénom(s) Nom » → [prénoms, nom] : le nom de famille est mis en or. */
const splitName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? [parts.slice(0, -1).join(" "), parts[parts.length - 1]] : [name, ""];
};

/** « Études en MPI (Mathématiques…) » / « Formation — ISEP » → titre + précision (frise du parcours). */
const splitStep = (text: string) => {
  const paren = /^(.*?)\s*\((.+)\)\s*$/.exec(text);
  if (paren) return { title: paren[1], detail: paren[2] };
  const dash = text.split(/\s+—\s+/);
  return dash.length > 1 ? { title: dash[0], detail: dash.slice(1).join(" — ") } : { title: text, detail: "" };
};

const DOMAIN_ICONS: [RegExp, React.ElementType][] = [
  [/web|mobile|dév|dev|logiciel|full|laravel|react|flutter/i, Laptop],
  [/\bia\b|ai\b|data|intelligence|agent/i, Cpu],
  [/formation|certif|academy|enseign/i, GraduationCap],
  [/innovation|afrique|impact/i, Lightbulb],
  [/réseau|reseau|télécom|telecom/i, Network],
  [/cloud|aws/i, Cloud],
  [/sécurité|securite|cyber/i, ShieldCheck],
  [/froid|clim/i, Snowflake],
  [/community|communaut/i, Users],
  [/digital|transformation/i, Settings2],
];
const domainIcon = (label: string) => DOMAIN_ICONS.find(([re]) => re.test(label))?.[1] ?? Sparkles;

const HIGHLIGHT_ICONS = [Users, Rocket, Handshake, Sparkles];

const parseHighlight = (line: string) => {
  const [value, ...label] = line.split("|");
  return { value: value.trim(), label: label.join("|").trim() };
};

const firstParagraph = (bio?: string) => (bio || "").split(/\n\s*\n/)[0]?.trim() || "";

/* ---------------- Page ---------------- */

export const CofounderProfilePage: React.FC = () => {
  const { leadership } = useSystemConfig();
  const { navigate } = useSiteNav();
  const [id, setId] = useState<string | null>(idFromUrl);
  const [showAllSteps, setShowAllSteps] = useState(false);

  useEffect(() => {
    const onPop = () => setId(idFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const members = useMemo(
    () => (leadership?.items ?? []).filter((m) => m.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [leadership]
  );
  const member: TeamMemberItem | undefined = members.find((m) => m.id === id) ?? members[0];

  useEffect(() => {
    if (member) document.title = `${member.name} — SEN AURA TECH`;
    setShowAllSteps(false);
  }, [member]);

  if (!member) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="text-[16px] text-ink-600">Cette présentation n'est pas disponible.</p>
        <button type="button" onClick={() => navigate("ecosystem")} className={buttonClass("primary", "md", "mt-6")}>
          Voir l'équipe
        </button>
      </div>
    );
  }

  const { title: roleTitle, detail: roleDetail } = splitRole(member.role);
  const [firstNames, lastName] = splitName(member.name);
  const tagline = member.tagline || roleDetail;
  const intro = firstParagraph(member.bio) || member.focus;
  const steps = (member.achievements ?? []).map(splitStep);
  const visibleSteps = showAllSteps ? steps : steps.slice(0, 3);
  const domains = (member.domains?.length ? member.domains : member.expertises ?? []).slice(0, 4);
  // Compétences complémentaires : celles qui ne figurent pas déjà dans les domaines (pas de doublon affiché)
  const extraExpertises = (member.expertises ?? []).filter((e) => !domains.includes(e));
  const vision = member.vision || member.focus;
  const highlights = (member.highlights ?? []).map(parseHighlight).filter((h) => h.value);
  const others = members.filter((m) => m.id !== member.id);
  const whatsapp = member.phone ? `https://wa.me/${member.phone.replace(/\D/g, "")}` : "";
  const introHtml = intro.startsWith(member.name) ? (
    <>
      <strong className="font-bold text-navy-900">{member.name}</strong>
      {intro.slice(member.name.length)}
    </>
  ) : (
    intro
  );

  const scrollToStory = () => document.getElementById("cofondateur-parcours")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="bg-ink-50/60 pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <button type="button" onClick={() => navigate("ecosystem")} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-600 hover:text-navy-900">
          <ArrowLeft className="h-4 w-4" /> Notre équipe
        </button>
      </div>

      {/* ================= Héros ================= */}
      <section aria-labelledby="cofondateur-nom" className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] bg-white shadow-card ring-1 ring-ink-100">
          {/* Carte de l'Afrique en filigrane */}
          <AfricaOutline className="pointer-events-none absolute -right-6 top-6 hidden h-[340px] w-[340px] text-gold-500 opacity-[0.07] lg:block" />
          {/* Bureau : le héros occupe tout le premier écran (sous l'en-tête) */}
          <div className="relative grid lg:min-h-[calc(100svh-9.5rem)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.45fr)_minmax(0,0.6fr)]">
            {/* Photo : portrait rond sur panneau marine, anneau or (comme sur la maquette) */}
            <div className="relative flex min-h-[340px] items-end justify-center overflow-hidden bg-navy-900 pt-10 sm:min-h-[420px] lg:min-h-[480px] lg:items-center lg:pt-0">
              <span className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-navy-800" aria-hidden="true" />
              <span className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-navy-800/70" aria-hidden="true" />
              <span className="absolute left-5 top-6 grid grid-cols-5 gap-1.5 opacity-50" aria-hidden="true">
                {Array.from({ length: 25 }).map((_, i) => (
                  <span key={i} className="h-1 w-1 rounded-full bg-gold-400" />
                ))}
              </span>
              <div className="relative mb-[-12%] aspect-square w-[78%] max-w-[380px] rounded-full bg-gold-500 p-2.5 shadow-raised lg:mb-0 lg:w-[84%]">
                <div className="h-full w-full overflow-hidden rounded-full bg-navy-800 ring-4 ring-navy-900">
                  {member.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element -- photo configurée dans l'administration (Cloudinary ou /images/team)
                    <img src={member.avatar} alt={member.name} className="h-full w-full object-cover object-[50%_12%]" />
                  ) : (
                    <span className="flex h-full items-center justify-center font-display text-[96px] font-extrabold text-gold-500">
                      {firstNames[0]}
                      {lastName[0]}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Identité (centrée verticalement sur le premier écran) */}
            <div className="relative flex flex-col items-start justify-center px-6 py-8 sm:px-10 lg:py-12">
              <span className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3.5 py-1.5 text-[13px] font-bold text-navy-950">
                <UserRound className="h-4 w-4" aria-hidden="true" /> {roleTitle.replace(/^Co-?f/i, "Co-f")}
              </span>
              <h1 id="cofondateur-nom" className="mt-4 font-display text-[36px] font-extrabold leading-[1.05] tracking-tight text-navy-900 sm:text-[48px] lg:text-[56px]">
                {firstNames} <span className="text-gold-700">{lastName}</span>
              </h1>
              <p className="mt-3 text-[16px] font-bold text-navy-900 sm:text-[18px]">{tagline}</p>
              <span className="mt-3 block h-1 w-16 rounded-full bg-gold-500" aria-hidden="true" />
              {intro && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-700">{introHtml}</p>}
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={scrollToStory} className={buttonClass("secondary", "md", "gap-2")}>
                  Découvrir son parcours <ArrowRight className="h-4 w-4" />
                </button>
                {member.videoUrl ? (
                  <a href={member.videoUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md", "gap-2")}>
                    <PlayCircle className="h-5 w-5" /> Voir la vidéo
                  </a>
                ) : member.linkedin ? (
                  <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "md", "gap-2")}>
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                ) : null}
              </div>
            </div>

            {/* Citation */}
            {member.quote && (
              <div className="relative flex items-center px-6 pb-8 sm:px-10 lg:px-6 lg:pb-0">
                <figure className="relative">
                  <Quote className="h-9 w-9 -scale-x-100 fill-gold-500 text-gold-500" aria-hidden="true" />
                  <blockquote className="mt-2 font-display text-[19px] font-bold italic leading-snug text-navy-900 lg:text-[21px]">{member.quote}</blockquote>
                  <span className="mt-3 block h-1 w-20 rounded-full bg-gold-500" aria-hidden="true" />
                </figure>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= Parcours · Domaines · Vision ================= */}
      <section className="mx-auto mt-6 grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] lg:px-8">
        {/* Parcours */}
        <article className="rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100">
          <header className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-on-strong">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="font-display text-[21px] font-extrabold text-navy-900">Son Parcours</h2>
          </header>
          {steps.length ? (
            <ol className="relative mt-5 space-y-4 border-l-2 border-gold-500/50 pl-6">
              {visibleSteps.map((s, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-gold-500 shadow" aria-hidden="true" />
                  <p className="text-[14.5px] font-bold text-navy-900">{s.title}</p>
                  {s.detail && <p className="text-[13px] text-ink-600">{s.detail}</p>}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-[14px] text-ink-600">Parcours bientôt disponible.</p>
          )}
          {steps.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllSteps((v) => !v)}
              aria-expanded={showAllSteps}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink-50 px-4 py-2 text-[13px] font-semibold text-navy-900 hover:bg-navy-50"
            >
              {showAllSteps ? "Réduire" : "Voir tout son parcours"} <ArrowRight className={`h-3.5 w-3.5 transition-transform ${showAllSteps ? "-rotate-90" : ""}`} />
            </button>
          )}
        </article>

        {/* Domaines d'expertise */}
        <article className="rounded-[24px] bg-navy-900 p-6 text-on-strong shadow-raised">
          <header className="flex items-center gap-3">
            <Settings2 className="h-8 w-8 text-gold-500" aria-hidden="true" />
            <h2 className="font-display text-[21px] font-extrabold">Ses Domaines d'Expertise</h2>
          </header>
          <ul className={`mt-6 grid gap-y-6 ${domains.length >= 4 ? "grid-cols-2 sm:grid-cols-4" : domains.length === 3 ? "grid-cols-3" : "grid-cols-2"} sm:divide-x sm:divide-white/15`}>
            {domains.map((d) => {
              const Icon = domainIcon(d);
              return (
                <li key={d} className="flex flex-col items-center px-2 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-700 ring-1 ring-white/10">
                    <Icon className="h-7 w-7 text-gold-500" aria-hidden="true" />
                  </span>
                  <span className="mt-3 text-[14px] font-semibold leading-snug">{d}</span>
                </li>
              );
            })}
          </ul>
          {extraExpertises.length > 0 ? (
            <ul className="mt-6 flex flex-wrap gap-1.5 border-t border-white/10 pt-5">
              {extraExpertises.map((e) => (
                <li key={e} className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-on-strong/90">
                  {e}
                </li>
              ))}
            </ul>
          ) : null}
        </article>

        {/* Vision */}
        <article className="relative overflow-hidden rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100">
          <header className="flex items-center gap-3">
            <Eye className="h-9 w-9 text-gold-500" aria-hidden="true" />
            <h2 className="font-display text-[21px] font-extrabold text-navy-900">Sa Vision</h2>
          </header>
          <p className="mt-5 border-l-4 border-gold-500 pl-4 text-[15px] leading-relaxed text-ink-700">
            {vision || "Contribuer à une Afrique plus innovante et plus connectée."}
          </p>
          <AfricaOutline className="pointer-events-none absolute -bottom-10 -right-8 h-40 w-40 text-gold-500 opacity-[0.08]" />
        </article>
      </section>

      {/* ================= Présentation complète ================= */}
      {member.bio && (
        <section id="cofondateur-parcours" aria-labelledby="cofondateur-bio" className="mx-auto mt-6 max-w-7xl scroll-mt-24 px-4 sm:px-6 lg:px-8">
          <div className="rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100 sm:p-8">
            <h2 id="cofondateur-bio" className="font-display text-[21px] font-extrabold text-navy-900">
              Présentation
            </h2>
            <p className="mt-4 max-w-4xl whitespace-pre-line text-[15px] leading-relaxed text-ink-700">{member.bio}</p>
            {(member.linkedin || member.email || whatsapp) && (
              <div className="mt-6 flex flex-wrap gap-2 border-t border-ink-100 pt-5">
                {member.linkedin && (
                  <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "sm", "gap-2")}>
                    <Linkedin className="h-4 w-4" /> LinkedIn
                  </a>
                )}
                {member.email && (
                  <a href={`mailto:${member.email}`} className={buttonClass("outline", "sm", "gap-2")}>
                    <Mail className="h-4 w-4" /> E-mail
                  </a>
                )}
                {whatsapp && (
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "sm", "gap-2")}>
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================= Chiffres clés ================= */}
      {highlights.length > 0 && (
        <section aria-labelledby="cofondateur-realisations" className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 rounded-[24px] bg-white p-6 shadow-card ring-1 ring-ink-100 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-ink-100">
            <div className="flex items-center gap-4">
              <Users className="h-10 w-10 shrink-0 text-navy-900" aria-hidden="true" />
              <div>
                <h2 id="cofondateur-realisations" className="font-display text-[19px] font-extrabold text-navy-900">
                  Quelques Réalisations
                </h2>
                <p className="text-[13.5px] text-navy-700">Un engagement constant pour l'éducation, l'innovation et l'impact social.</p>
              </div>
            </div>
            {highlights.slice(0, 3).map((h, i) => {
              const Icon = HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length];
              return (
                <div key={h.value + h.label} className="flex items-center gap-4 lg:pl-6">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy-50">
                    <Icon className="h-6 w-6 text-navy-900" aria-hidden="true" />
                  </span>
                  <p>
                    <span className="block font-display text-[22px] font-extrabold leading-tight text-navy-900">{h.value}</span>
                    <span className="text-[13.5px] text-ink-600">{h.label}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= Appel à l'action ================= */}
      <section className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-[28px] bg-navy-900 px-6 py-6 text-center text-on-strong sm:flex-row sm:justify-between sm:px-10 sm:text-left">
          <span className="absolute -bottom-20 -right-12 h-44 w-44 rounded-full border-[8px] border-gold-500/30" aria-hidden="true" />
          <p className="relative flex items-center gap-3 font-display text-[17px] font-bold italic sm:text-[20px]">
            <Rocket className="hidden h-7 w-7 shrink-0 text-gold-500 sm:block" aria-hidden="true" />
            Ensemble, construisons une Afrique plus innovante et plus connectée !
          </p>
          <button type="button" onClick={() => navigate("contact")} className={buttonClass("secondary", "md", "relative shrink-0 gap-2")}>
            Rejoindre le mouvement <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* ================= Les autres cofondateurs ================= */}
      {others.length > 0 && (
        <section aria-labelledby="cofondateur-autres" className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="cofondateur-autres" className="font-display text-[19px] font-extrabold text-navy-900">
            Les autres cofondateurs
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {others.map((o) => (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => {
                    openCofounder(o.id, navigate);
                    setId(o.id);
                  }}
                  className="group flex w-full items-center gap-4 rounded-2xl bg-white p-3 text-left shadow-card ring-1 ring-ink-100 transition hover:-translate-y-0.5 hover:shadow-raised"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- photo configurée dans l'administration */}
                  {o.avatar ? <img src={o.avatar} alt="" className="h-16 w-16 rounded-xl object-cover object-top" /> : <span className="h-16 w-16 rounded-xl bg-navy-900" />}
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-navy-900">{o.name}</span>
                    <span className="block truncate text-[13px] font-semibold text-gold-700">{splitRole(o.role).detail}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-navy-900" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
