import React from "react";
import { CheckCircle2 } from "lucide-react";
import { AmbassadorApplicationDTO } from "@/services/api/contracts";
import { AmbassadorStatusBadge } from "../../components/AmbassadorStatusBadge";

/** Confirmation affichée après l'enregistrement réel de la candidature par l'API. */
export const ApplicationSuccess: React.FC<{ submittedApp: AmbassadorApplicationDTO }> = ({ submittedApp }) => (
  <div className="text-center">
    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-500/10 text-success-500">
      <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
    </span>
    <p className="mt-4 text-[15px] leading-relaxed text-ink-700">
      Merci <strong className="text-navy-900">{submittedApp.fullName}</strong>. Notre équipe étudie votre profil et vous
      informera de sa décision par email et WhatsApp.
    </p>
    <dl className="mt-5 divide-y divide-ink-100 rounded-2xl border border-ink-100 text-left text-[13.5px]">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <dt className="text-ink-600">Référence</dt>
        <dd className="font-semibold text-navy-900">{submittedApp.id}</dd>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <dt className="text-ink-600">Statut</dt>
        <dd>
          <AmbassadorStatusBadge status={submittedApp.status || "EN_ATTENTE"} />
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <dt className="text-ink-600">Téléphone</dt>
        <dd className="font-medium text-navy-900">{submittedApp.phone}</dd>
      </div>
      {!!submittedApp.contactDomains?.length && (
        <div className="flex items-start justify-between gap-3 px-4 py-3">
          <dt className="shrink-0 text-ink-600">Secteurs</dt>
          <dd className="text-right font-medium text-navy-900">{submittedApp.contactDomains.join(", ")}</dd>
        </div>
      )}
    </dl>
  </div>
);
