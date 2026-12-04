/**
 * « Parcourir les espaces » : chaque type d'espace (Client, Prestataire Pro, Vendeur, Formateur, Ambassadeur,
 * Partenaire) s'ouvre en consultation (« Voir comme », lecture seule) sur le compte TEST correspondant,
 * ou sur le compte réel choisi. L'admin vérifie ainsi chaque écran avec de vraies données.
 */
import React, { useState } from "react";
import { Can, viewAsActions } from "@/shared/shell";
import { Briefcase, Eye, GraduationCap, Handshake, LayoutGrid, Megaphone, RefreshCw, Store, User } from "lucide-react";
import type { SpaceEntryDTO, SpaceType } from "@/services/api/contract/domains/admin";
import { Badge, Button, Card, EmptyState, useNotice } from "@/shared/ui";
import { useAdminSpaces } from "../../hooks/useAdminData";
import type { AdminDashboardProps } from "../../types";

const ICONS: Record<SpaceType, React.ComponentType<{ className?: string }>> = {
  CLIENT: User,
  PROFESSIONAL: Briefcase,
  VENDEUR: Store,
  FORMATEUR: GraduationCap,
  AMBASSADOR: Megaphone,
  PARTENAIRE: Handshake,
};

const SpaceCard: React.FC<{ space: SpaceEntryDTO; busy: boolean; onOpen: (userId: string, name: string) => void }> = ({
  space,
  busy,
  onOpen,
}) => {
  const [selected, setSelected] = useState(space.candidates[0]?.userId ?? "");
  const current = space.candidates.find((c) => c.userId === selected) ?? space.candidates[0];
  const Icon = ICONS[space.type];
  const selectId = `space-${space.type}`;

  return (
    <Card padding="lg" className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-700">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-[16px] font-bold text-navy-900">{space.label}</h3>
          <p className="mt-0.5 text-[13px] text-ink-600">{space.description}</p>
        </div>
      </div>

      {space.candidates.length === 0 ? (
        <p className="mt-4 rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-600">
          Aucun compte actif de ce type pour le moment.
        </p>
      ) : (
        <div className="mt-4 flex flex-1 flex-col gap-3">
          <div>
            <label htmlFor={selectId} className="mb-1 block text-[12.5px] font-semibold text-navy-900">
              Compte consulté
            </label>
            <select
              id={selectId}
              name={selectId}
              value={current?.userId}
              onChange={(e) => setSelected(e.target.value)}
              className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-[13.5px] text-navy-900 focus:border-navy-900 focus:outline-none"
            >
              {space.candidates.map((c) => (
                <option key={c.userId} value={c.userId}>
                  {c.fullName}
                  {c.isTestAccount ? " (TEST)" : ""}
                  {c.pending ? " — en attente" : ""}
                </option>
              ))}
            </select>
          </div>
          {current && (
            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-600">
              <span>{current.phone}</span>
              {current.detail && <span>· {current.detail}</span>}
              {current.isTestAccount && <Badge tone="neutral">TEST</Badge>}
              {current.pending && <Badge tone="warning">Profil en attente</Badge>}
            </div>
          )}
          {/* « Voir comme » (identite.consultations, réservée) : super-administrateur seul */}
          <Can superAdmin>
            <div className="mt-auto pt-1">
              <Button
                fullWidth
                icon={<Eye className="h-4 w-4" />}
                loading={busy}
                disabled={!current}
                onClick={() => current && onOpen(current.userId, current.fullName)}
              >
                Ouvrir l'espace {space.label}
              </Button>
            </div>
          </Can>
        </div>
      )}
    </Card>
  );
};

export const AdminSpacesTab: React.FC<AdminDashboardProps> = () => {
  const { spaces, loading, error, reload } = useAdminSpaces();
  const { notify, noticeEl } = useNotice();
  const [opening, setOpening] = useState<string | null>(null);

  const open = async (userId: string, name: string) => {
    setOpening(userId);
    const res = await viewAsActions.start(userId, { tab: "spaces" });
    setOpening(null);
    if (!res.ok) notify("error", `Impossible d'ouvrir l'espace de ${name} : ${res.error}`);
    else window.scrollTo({ top: 0 });
  };

  return (
    <div className="space-y-5">
      <Card padding="lg">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
              <LayoutGrid className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-extrabold text-navy-900">Parcourir les espaces</h2>
              <p className="mt-0.5 max-w-2xl text-[13.5px] text-ink-600">
                Ouvrez chaque espace tel que son titulaire le voit, avec ses vraies données. La consultation est en
                lecture seule (aucune modification possible), limitée à 15 minutes et enregistrée dans le journal
                d'audit. « Quitter » vous ramène ici.
              </p>
            </div>
          </div>
          <Button size="sm" variant="ghost" icon={<RefreshCw className="h-4 w-4" />} loading={loading} onClick={reload}>
            Actualiser
          </Button>
        </div>
      </Card>

      {noticeEl}

      {error ? (
        <Card padding="lg">
          <EmptyState icon={<LayoutGrid className="h-5 w-5" />} title="Espaces indisponibles" text={error} />
          <div className="mt-3 flex justify-center">
            <Button size="sm" variant="outline" onClick={reload}>
              Réessayer
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {loading && !spaces.length
            ? Array.from({ length: 6 }, (_, i) => <Card key={i} padding="lg" className="h-[220px] animate-pulse" />)
            : spaces.map((s) => (
                <SpaceCard
                  key={s.type}
                  space={s}
                  busy={!!opening && s.candidates.some((c) => c.userId === opening)}
                  onOpen={open}
                />
              ))}
        </div>
      )}
    </div>
  );
};
