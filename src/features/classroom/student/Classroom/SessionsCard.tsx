/** Onglet « Séances en direct » : bouton « Rejoindre » actif 15 minutes avant le début. */
import React from "react";
import { ExternalLink, Video } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState } from "@/shared/ui";
import { meetingProvider, sessionState } from "@/domains/academy";
import type { ClassroomDTO } from "@/services/api/contract/domains/classroom";
import { SESSION_LABEL } from "../../trainer/SessionsPanel";
import { fmtDateTime } from "../../utils";

export const SessionsCard: React.FC<{ sessions: ClassroomDTO["sessions"] }> = ({ sessions }) => (
  <Card>
    <CardHeader title="Séances en direct" />
    {sessions.length === 0 ? (
      <EmptyState
        icon={<Video className="h-5 w-5" />}
        title="Aucune séance programmée"
        text="Votre formateur annoncera ici les prochaines visioconférences."
      />
    ) : (
      <ul className="divide-y divide-ink-100">
        {sessions.map((s) => {
          const state = sessionState(s.startsAt, s.durationMin);
          const st = SESSION_LABEL[state];
          const joinable = state === "OUVERTE" || state === "EN_COURS";
          return (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
                <Video className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-navy-900">
                  {s.title} <Badge tone={st.tone}>{st.text}</Badge>
                </span>
                <span className="block text-[12.5px] text-ink-600">
                  {fmtDateTime(s.startsAt)} · {s.durationMin} min · {meetingProvider(s.link)}
                </span>
                {s.notes && <span className="mt-1 block text-[13px] text-ink-700">{s.notes}</span>}
              </span>
              {state !== "TERMINEE" &&
                (joinable ? (
                  <a
                    href={s.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-gold-500 px-4 text-[14px] font-bold text-navy-950 hover:bg-gold-400"
                  >
                    Rejoindre <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-[12.5px] text-ink-500">Bouton actif 15 min avant le début</span>
                ))}
            </li>
          );
        })}
      </ul>
    )}
  </Card>
);
