import React from "react";
import { ArrowRight, Rocket } from "lucide-react";
import type { TeamMemberItem } from "@/config/system-config";
import { buttonClass } from "@/shared/ui";
import { splitRole } from "../../components/cofounder/helpers";
import { openCofounder } from "./links";

/** Appel à l'action et liens vers les autres cofondateurs. */
export const CofounderFooter: React.FC<{
  others: TeamMemberItem[];
  navigate: (tab: string) => void;
  setId: (id: string) => void;
}> = ({ others, navigate, setId }) => (
  <>
    {/* ================= Appel à l'action ================= */}
    <section className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-[28px] bg-navy-900 px-6 py-6 text-center text-on-strong sm:flex-row sm:justify-between sm:px-10 sm:text-left">
        <span
          className="absolute -bottom-20 -right-12 h-44 w-44 rounded-full border-[8px] border-gold-500/30"
          aria-hidden="true"
        />
        <p className="relative flex items-center gap-3 font-display text-[17px] font-bold italic sm:text-[20px]">
          <Rocket className="hidden h-7 w-7 shrink-0 text-gold-500 sm:block" aria-hidden="true" />
          Ensemble, construisons une Afrique plus innovante et plus connectée !
        </p>
        <button
          type="button"
          onClick={() => navigate("contact")}
          className={buttonClass("secondary", "md", "relative shrink-0 gap-2")}
        >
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
                {o.avatar ? (
                  <img src={o.avatar} alt="" className="h-16 w-16 rounded-xl object-cover object-top" />
                ) : (
                  <span className="h-16 w-16 rounded-xl bg-navy-900" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-navy-900">{o.name}</span>
                  <span className="block truncate text-[13px] font-semibold text-gold-700">
                    {splitRole(o.role).detail}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-navy-900"
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
      </section>
    )}
  </>
);
