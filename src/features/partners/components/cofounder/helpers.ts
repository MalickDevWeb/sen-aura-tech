/** Page cofondateur : lecture de l'adresse et mise en forme des textes saisis dans l'admin. */
import type React from "react";
import {
  Cloud,
  Cpu,
  GraduationCap,
  Handshake,
  Laptop,
  Lightbulb,
  Network,
  Rocket,
  Settings2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Users,
} from "lucide-react";

export const idFromUrl = () =>
  typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("id");

/* ---------------- Petits utilitaires d'affichage ---------------- */

export const splitRole = (role: string) => {
  const [title, ...rest] = role.split(/\s+—\s+/);
  return { title: rest.length ? title : "Co-fondateur", detail: rest.length ? rest.join(" — ") : role };
};

/** « Prénom(s) Nom » → [prénoms, nom] : le nom de famille est mis en or. */
export const splitName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? [parts.slice(0, -1).join(" "), parts[parts.length - 1]] : [name, ""];
};

/** « Études en MPI (Mathématiques…) » / « Formation — ISEP » → titre + précision (frise du parcours). */
export const splitStep = (text: string) => {
  const paren = /^(.*?)\s*\((.+)\)\s*$/.exec(text);
  if (paren) return { title: paren[1], detail: paren[2] };
  const dash = text.split(/\s+—\s+/);
  return dash.length > 1 ? { title: dash[0], detail: dash.slice(1).join(" — ") } : { title: text, detail: "" };
};

export const DOMAIN_ICONS: [RegExp, React.ElementType][] = [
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
export const domainIcon = (label: string) => DOMAIN_ICONS.find(([re]) => re.test(label))?.[1] ?? Sparkles;

export const HIGHLIGHT_ICONS = [Users, Rocket, Handshake, Sparkles];

export const parseHighlight = (line: string) => {
  const [value, ...label] = line.split("|");
  return { value: value.trim(), label: label.join("|").trim() };
};

export const firstParagraph = (bio?: string) => (bio || "").split(/\n\s*\n/)[0]?.trim() || "";

/* ---------------- Page ---------------- */
