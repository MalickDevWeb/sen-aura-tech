import React from "react";
import { Medal, Trophy } from "lucide-react";
import { Badge, Card, EmptyState, UserAvatar, DataTable, PriceDisplay } from "@/shared/ui";
import type { LeaderboardRow } from "../../hooks/useAmbassador";

interface AmbassadorLeaderboardTabProps {
  leaderboard: LeaderboardRow[];
  ambassadorCode: string;
  isLoading: boolean;
}

const PODIUM_STYLE = ["bg-gold-500 text-navy-950", "bg-ink-200 text-navy-900", "bg-gold-200 text-gold-900"];

export const AmbassadorLeaderboardTab: React.FC<AmbassadorLeaderboardTabProps> = ({
  leaderboard,
  ambassadorCode,
  isLoading,
}) => {
  const me = leaderboard.find((r) => r.code === ambassadorCode);
  const podium = leaderboard.slice(0, 3);

  if (!leaderboard.length) {
    return (
      <Card>
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title={isLoading ? "Chargement du classement…" : "Le classement n'est pas encore disponible"}
          text={isLoading ? undefined : "Il se construit à partir des prospects et commissions du réseau."}
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-[14.5px] text-ink-600">
        Classement du réseau selon les commissions générées.
        {me ? (
          <>
            {" "}
            Vous êtes <strong className="text-navy-900">n° {me.rank}</strong> sur {leaderboard.length}.
          </>
        ) : (
          " Déclarez vos premiers prospects pour y apparaître."
        )}
      </p>

      <ol className="grid gap-4 sm:grid-cols-3" aria-label="Podium">
        {podium.map((r, i) => (
          <Card
            as="li"
            key={r.code}
            className={`flex items-center gap-4 ${r.code === ambassadorCode ? "ring-2 ring-gold-500" : ""}`}
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-[17px] font-extrabold ${PODIUM_STYLE[i]}`}
            >
              {r.rank}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-bold text-navy-900">{r.name}</p>
              <p className="text-[12.5px] text-ink-600">
                {r.projectsCount} projet{r.projectsCount > 1 ? "s" : ""} signé{r.projectsCount > 1 ? "s" : ""}
              </p>
              <PriceDisplay variant="amount" amountFcfa={r.commissionsEarnedFCFA} className="text-[14px]" />
            </div>
            {i === 0 && <Medal className="h-6 w-6 shrink-0 text-gold-500" aria-hidden="true" />}
          </Card>
        ))}
      </ol>

      <Card>
        <DataTable
          frame="inset"
          label="Classement complet"
          rows={leaderboard}
          rowKey={(r) => r.code}
          highlight={(r) => r.code === ambassadorCode}
          columns={[
            {
              key: "who",
              header: "Ambassadeur",
              render: (r) => (
                <div className="flex items-center gap-3">
                  <span className="w-8 shrink-0 text-center font-display text-[15px] font-extrabold text-gold-700">
                    #{r.rank}
                  </span>
                  <UserAvatar name={r.name} size={34} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy-900">
                      {r.name}
                      {r.code === ambassadorCode && (
                        <span className="ml-1.5 text-[12px] font-medium text-gold-700">(vous)</span>
                      )}
                    </p>
                    <p className="text-[12px] text-ink-500">{r.code}</p>
                  </div>
                </div>
              ),
            },
            { key: "city", header: "Ville", render: (r) => <span className="text-ink-700">{r.city || "—"}</span> },
            {
              key: "projects",
              header: "Projets signés",
              align: "center",
              render: (r) => <span className="font-semibold">{r.projectsCount}</span>,
            },
            {
              key: "earned",
              header: "Commissions",
              align: "right",
              render: (r) => (
                <PriceDisplay variant="amount" amountFcfa={r.commissionsEarnedFCFA} className="whitespace-nowrap" />
              ),
            },
            {
              key: "badge",
              header: "Distinction",
              align: "center",
              render: (r) => (r.badge ? <Badge tone={r.rank === 1 ? "gold" : "neutral"}>{r.badge}</Badge> : "—"),
            },
          ]}
        />
      </Card>
    </div>
  );
};
