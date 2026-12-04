/**
 * Paramètres → Barèmes : les taux et limites appliqués par la plateforme, en versions datées (ajout seul).
 * Un seul écran générique (ScaleVersionsPanel) branché sur chaque barème du contrat.
 */
import React, { useState } from "react";
import { Chips, Notice } from "@/shared/ui";
import { ScaleVersionsPanel } from "./ScaleVersionsPanel";
import { fiscalScale, payoutScale, tariffScale } from "./scales/money";
import { academyScale, commissionScale, partnerScale } from "./scales/rates";

const SCALES = [
  { id: "academy", label: academyScale.label, panel: () => <ScaleVersionsPanel def={academyScale} /> },
  { id: "ambassadeurs", label: commissionScale.label, panel: () => <ScaleVersionsPanel def={commissionScale} /> },
  { id: "partenaires", label: partnerScale.label, panel: () => <ScaleVersionsPanel def={partnerScale} /> },
  { id: "reversement", label: payoutScale.label, panel: () => <ScaleVersionsPanel def={payoutScale} /> },
  { id: "fiscal", label: fiscalScale.label, panel: () => <ScaleVersionsPanel def={fiscalScale} /> },
  { id: "tarifs", label: tariffScale.label, panel: () => <ScaleVersionsPanel def={tariffScale} /> },
] as const;

type ScaleId = (typeof SCALES)[number]["id"];

export const AdminScalesSection: React.FC = () => {
  const [active, setActive] = useState<ScaleId>("academy");
  const scale = SCALES.find((s) => s.id === active) ?? SCALES[0];
  return (
    <div className="space-y-5">
      <Notice tone="info" title="Barèmes datés">
        Chaque changement est une nouvelle version qui prend effet à la date choisie (jamais dans le passé). Les
        versions précédentes restent consultables et ce qui a déjà été créé (inscription, commission, facture,
        abonnement, retrait) garde la valeur de sa version.
      </Notice>
      <Chips<ScaleId> items={SCALES.map(({ id, label }) => ({ id, label }))} value={active} onChange={setActive} />
      <scale.panel key={scale.id} />
    </div>
  );
};
