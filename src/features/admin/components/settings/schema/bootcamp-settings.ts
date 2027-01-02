import { Eye } from "lucide-react";
import type { BootcampItem } from "@/config/system-config";
import type { CollectionDef } from "../types";

const newBootcamp = (): BootcampItem => ({
  id: `bootcamp-${Date.now()}`,
  title: "",
  duration: "",
  tag: "",
  level: "Débutant",
  desc: "",
  modules: [],
  imageUrl: "",
  directRegistration: true,
  externalUrl: "",
  whatsappUrl: "",
  whatsappGroupUrl: "",
  active: true,
});

export const bootcampsCollection: CollectionDef = {
  path: "academy.bootcamps.items",
  itemName: "bootcamp",
  addLabel: "Ajouter un bootcamp",
  empty: {
    title: "Aucun bootcamp enregistré",
    text: "Ajoutez votre premier bootcamp intensif pour l'afficher sur la page Academy.",
  },
  reorder: true,
  flags: [{ key: "active", onLabel: "Actif", offLabel: "Masqué", icon: Eye, defaultOn: true }],
  prepare: (item: BootcampItem) => ({ ...item, active: item.active !== false }),
  newItem: newBootcamp,
  duplicate: (item: BootcampItem) => ({ ...item, id: `bootcamp-${Date.now()}`, title: `${item.title} (copie)` }),
  summary: (item: BootcampItem) => ({
    title: item.title || "Bootcamp sans titre",
    subtitle: item.desc,
    meta: [item.tag, item.duration].filter(Boolean).join(" · ") || undefined,
    image: item.imageUrl,
  }),
  fields: [
    {
      kind: "text",
      path: "title",
      label: "Titre du bootcamp",
      required: true,
      wide: true,
      placeholder: "Ex. Bootcamp Web Fullstack Next.js",
    },
    { kind: "text", path: "tag", label: "Badge / Domaine", required: true, placeholder: "Ex. Code & Cloud" },
    { kind: "text", path: "duration", label: "Durée", required: true, placeholder: "Ex. 12 semaines" },
    {
      kind: "select",
      path: "level",
      label: "Niveau",
      options: [
        { value: "Débutant", label: "Débutant" },
        { value: "Intermédiaire", label: "Intermédiaire" },
        { value: "Tous niveaux", label: "Tous niveaux" },
      ],
    },
    {
      kind: "textarea",
      path: "desc",
      label: "Description du bootcamp",
      hint: "Utilisez ## pour un titre, - pour une puce et **texte** pour mettre en gras.",
      required: true,
      rows: 8,
      wide: true,
    },
    { kind: "list", path: "modules", label: "Modules / programme", placeholder: "Ex. HTML, CSS et JavaScript" },
    { kind: "image", path: "imageUrl", label: "Photo du bootcamp", folder: "sen_aura_tech_uploads", wide: true },
    {
      kind: "toggle",
      path: "directRegistration",
      label: "Inscription directe sur SEN AURA TECH",
      hint: "Affiche le formulaire interne.",
    },
    { kind: "text", path: "externalUrl", label: "Lien externe d'inscription", type: "url", placeholder: "https://" },
    { kind: "text", path: "whatsappUrl", label: "WhatsApp individuel", type: "url", placeholder: "https://wa.me/..." },
    {
      kind: "text",
      path: "whatsappGroupUrl",
      label: "Groupe WhatsApp",
      type: "url",
      placeholder: "https://chat.whatsapp.com/...",
    },
  ],
};
