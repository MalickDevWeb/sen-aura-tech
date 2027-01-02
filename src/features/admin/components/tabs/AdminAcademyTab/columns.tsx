/** Academy (admin) : champs de création, statut / prix d'une formation, colonnes des tableaux. */
import React from "react";
import { GraduationCap } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Badge, UserAvatar, type DataTableColumn } from "@/shared/ui";
import type { AdminField } from "../../AdminFormDialog";

export const COURSE_FIELDS: AdminField[] = [
  { name: "title", label: "Titre de la formation", required: true },
  { name: "category", label: "Catégorie", required: true, placeholder: "Ex. IA & Data" },
  {
    name: "priceFCFA",
    label: "Prix (FCFA)",
    type: "number",
    required: true,
    min: 0,
    hint: "0 pour une formation gratuite",
  },
  { name: "duration", label: "Durée", placeholder: "Ex. 20 heures" },
  { name: "startAt", label: "Date de démarrage (facultative)", type: "date" },
  {
    name: "level",
    label: "Niveau",
    type: "select",
    options: ["Tous niveaux", "Débutant", "Intermédiaire", "Avancé"].map((v) => ({ value: v, label: v })),
  },
  {
    name: "status",
    label: "Publication",
    type: "select",
    options: [
      { value: "BROUILLON", label: "Brouillon" },
      { value: "PUBLIE", label: "Publier maintenant" },
    ],
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    hint: "Mise en forme : # Titre, ## Sous-titre, **mot en gras**, - élément de liste (les retours à la ligne sont conservés).",
  },
];

export const isPublished = (c: { status: string }) => c.status === "PUBLIE"; // statut normalisé par le mappeur (mappers/academy.ts)
export const coursePrice = (c: { priceFCFA: number }) => c.priceFCFA;

export const courseColumns = (currency: "FCFA" | "EUR"): DataTableColumn<any>[] => [
  {
    key: "course",
    header: "Formation",
    primary: true,
    render: (c) => (
      <span className="flex min-w-0 items-center gap-3">
        {c.coverImage || c.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={c.coverImage || c.image}
            alt=""
            className="h-11 w-14 shrink-0 rounded-xl border border-ink-100 object-cover"
          />
        ) : (
          <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <GraduationCap className="h-5 w-5" />
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate font-semibold text-navy-900">{c.title || c.name}</span>
          <span className="block truncate text-[12.5px] text-ink-600">
            {[c.instructorName || c.instructor, c.duration].filter(Boolean).join(" · ") || "—"}
          </span>
          <span className="block truncate text-[11px] text-ink-500">ID : {c.id}</span>
        </span>
      </span>
    ),
  },
  { key: "category", header: "Catégorie", render: (c) => c.category || "—" },
  { key: "enrolled", header: "Inscrits", render: (c) => c.studentsCount },
  {
    key: "price",
    header: "Prix",
    className: "whitespace-nowrap",
    render: (c) => (coursePrice(c) ? formatCurrency(coursePrice(c), currency) : "Gratuit"),
  },
  {
    key: "status",
    header: "Statut",
    render: (c) => (isPublished(c) ? <Badge tone="success">Publiée</Badge> : <Badge>Brouillon</Badge>),
  },
];

export const studentColumns: DataTableColumn<any>[] = [
  {
    key: "student",
    header: "Apprenant",
    primary: true,
    render: (s) => (
      <span className="flex min-w-0 items-center gap-3">
        <UserAvatar name={s.name || s.fullName} size={36} />
        <span className="min-w-0">
          <span className="block truncate font-semibold text-navy-900">{s.name || s.fullName}</span>
          <span className="block truncate text-[12.5px] text-ink-600">{s.phone || s.email || "—"}</span>
        </span>
      </span>
    ),
  },
  {
    key: "course",
    header: "Formation",
    render: (s) => s.course || (Array.isArray(s.enrolledCourses) ? `${s.enrolledCourses.length} formation(s)` : "—"),
  },
  {
    key: "progress",
    header: "Progression",
    render: (s) =>
      typeof s.progress === "number" ? (
        <span className="flex items-center gap-2">
          <span className="h-2 w-20 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
            <span
              className="block h-full rounded-full bg-gold-500"
              style={{ width: `${Math.min(100, s.progress)}%` }}
            />
          </span>
          <span className="text-[12.5px] font-semibold">{s.progress}%</span>
        </span>
      ) : (
        "—"
      ),
  },
  {
    key: "certificate",
    header: "Certificat",
    render: (s) =>
      s.certificateRevoked ? (
        <Badge tone="warning">Révoqué</Badge>
      ) : s.certificateId ? (
        <Badge tone="success">{s.certificateId}</Badge>
      ) : (
        <span className="text-ink-500">—</span>
      ),
  },
];
