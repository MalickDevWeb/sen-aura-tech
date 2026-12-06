import React from "react";
import { Check } from "lucide-react";
import { APPLICATION_STEPS } from "../hooks/applicationForm";

/** Indicateur d'étapes du formulaire de candidature. */
export const StepIndicator: React.FC<{ step: number }> = ({ step }) => (
  <ol className="grid grid-cols-4 gap-2" aria-label="Étapes de la candidature">
    {APPLICATION_STEPS.map((label, i) => {
      const n = i + 1;
      const done = n < step;
      const current = n === step;
      return (
        <li
          key={label}
          aria-current={current ? "step" : undefined}
          className="flex flex-col items-center gap-1.5 text-center"
        >
          <span className="flex w-full items-center">
            <span
              className={`h-0.5 flex-1 ${i === 0 ? "invisible" : done || current ? "bg-navy-900" : "bg-ink-200"}`}
            />
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
                done
                  ? "bg-navy-900 text-on-strong"
                  : current
                    ? "bg-gold-500 text-navy-950 ring-4 ring-gold-100"
                    : "bg-ink-100 text-ink-500"
              }`}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> : n}
            </span>
            <span
              className={`h-0.5 flex-1 ${i === APPLICATION_STEPS.length - 1 ? "invisible" : done ? "bg-navy-900" : "bg-ink-200"}`}
            />
          </span>
          <span className={`text-[12px] ${current ? "font-bold text-navy-900" : "font-medium text-ink-500"}`}>
            {label}
            {done && <span className="sr-only"> (terminée)</span>}
          </span>
        </li>
      );
    })}
  </ol>
);
