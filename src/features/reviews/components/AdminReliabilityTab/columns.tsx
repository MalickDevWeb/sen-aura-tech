/** Avis & fiabilité (admin) : colonnes du tableau (professionnel, note, fiabilité, compte). */
import React from "react";
import { Badge, type DataTableColumn } from "@/shared/ui";
import { RELIABILITY_ADVICE, RELIABILITY_LABELS, REVIEW_TARGET_LABELS } from "@/domains/avis";
import type { ReliabilityRowDTO } from "@/services/api/contract/domains/reviews";
import { StarRating } from "../Stars";
import { LEVEL_TONE } from "../ReceivedReviewsPanel";

export const reliabilityColumns: DataTableColumn<ReliabilityRowDTO>[] = [
  {
    key: "who",
    header: "Professionnel",
    primary: true,
    render: (r) => (
      <span className="block min-w-0 max-w-[15rem]">
        <span className="block truncate font-semibold text-navy-900">{r.name}</span>
        <span className="block truncate text-[12.5px] text-ink-600">
          {r.roles.map((x) => REVIEW_TARGET_LABELS[x]).join(" · ")}
        </span>
      </span>
    ),
  },
  {
    key: "rating",
    header: "Note",
    render: (r) => (
      <span className="block whitespace-nowrap">
        <StarRating value={r.average} size={14} />
        <span className="block text-[12.5px] text-ink-600">
          {r.average.toLocaleString("fr-FR")} / 5 · {r.count} avis
          {r.lowCount ? ` · ${r.lowCount} négatif${r.lowCount > 1 ? "s" : ""}` : ""}
        </span>
      </span>
    ),
  },
  {
    key: "level",
    header: "Fiabilité",
    aside: true,
    render: (r) => (
      <span className="flex max-w-[16rem] flex-col items-start gap-1">
        <Badge tone={LEVEL_TONE[r.level]}>{RELIABILITY_LABELS[r.level]}</Badge>
        <span className="text-[12px] leading-snug text-ink-600">{RELIABILITY_ADVICE[r.level]}</span>
      </span>
    ),
  },
  {
    key: "account",
    header: "Compte",
    render: (r) =>
      !r.hasAccount ? (
        <span className="text-[12.5px] text-ink-500">Fiche sans compte</span>
      ) : (
        <Badge tone={r.accountStatus === "SUSPENDED" ? "danger" : "success"}>
          {r.accountStatus === "SUSPENDED" ? "Suspendu" : "Actif"}
        </Badge>
      ),
  },
];
