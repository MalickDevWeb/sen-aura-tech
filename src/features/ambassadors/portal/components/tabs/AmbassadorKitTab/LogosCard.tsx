import React from "react";
import { Download } from "lucide-react";
import { Card, buttonClass } from "@/shared/ui";
import { LOGOS } from "./kit-helpers";

/** Carte des logos officiels téléchargeables. */
export const LogosCard: React.FC = () => (
  <Card>
    <h3 className="text-[16px] font-bold text-navy-900">Logos officiels</h3>
    <p className="mt-1 text-[13.5px] text-ink-600">Fichiers PNG haute définition sur fond transparent.</p>
    <ul className="mt-4 grid gap-4 sm:grid-cols-3">
      {LOGOS.map((l) => (
        <li key={l.file} className="overflow-hidden rounded-2xl border border-ink-100">
          <div className={`flex h-32 items-center justify-center p-5 ${l.dark ? "bg-navy-900" : "bg-ink-50"}`}>
            <img src={l.file} alt={`${l.name} SEN AURA TECH`} className="max-h-full w-auto object-contain" />
          </div>
          <div className="flex items-center justify-between gap-3 p-3.5">
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-navy-900">{l.name}</p>
              <p className="text-[12px] text-ink-500">{l.note}</p>
            </div>
            <a href={l.file} download className={buttonClass("ghost", "icon")} aria-label={`Télécharger ${l.name}`}>
              <Download className="h-4 w-4" />
            </a>
          </div>
        </li>
      ))}
    </ul>
  </Card>
);
