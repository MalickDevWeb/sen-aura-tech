import React from "react";
import { Save } from "lucide-react";
import { Button } from "@/shared/ui";

interface CapaciteTabProps {
  capMax: string;
  setCapMax: (v: string) => void;
  placesRes: string;
  setPlacesRes: (v: string) => void;
  ouvert: boolean;
  setOuvert: (v: boolean) => void;
  autoriserAttente: boolean;
  setAutoriserAttente: (v: boolean) => void;
  masquerPrix: boolean;
  setMasquerPrix: (v: boolean) => void;
  onSave: (e: React.FormEvent) => void;
}

export const CapaciteTab: React.FC<CapaciteTabProps> = ({
  capMax,
  setCapMax,
  placesRes,
  setPlacesRes,
  ouvert,
  setOuvert,
  autoriserAttente,
  setAutoriserAttente,
  masquerPrix,
  setMasquerPrix,
  onSave,
}) => (
  <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
    <label className="block text-sm">
      <span className="font-semibold text-navy-900">Capacité maximale (vide = illimité)</span>
      <input
        type="number"
        min={1}
        value={capMax}
        onChange={(e) => setCapMax(e.target.value)}
        placeholder="Ex : 30"
        className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 text-sm"
      />
    </label>
    <label className="block text-sm">
      <span className="font-semibold text-navy-900">Places réservées (distinctes des confirmés)</span>
      <input
        type="number"
        min={0}
        value={placesRes}
        onChange={(e) => setPlacesRes(e.target.value)}
        className="mt-1 w-full rounded-xl border border-navy-200 px-3 py-2 text-sm"
      />
    </label>
    <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
      <input type="checkbox" checked={ouvert} onChange={(e) => setOuvert(e.target.checked)} />
      Inscriptions ouvertes
    </label>
    <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
      <input type="checkbox" checked={autoriserAttente} onChange={(e) => setAutoriserAttente(e.target.checked)} />
      Autoriser la liste d&apos;attente quand complet
    </label>
    <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
      <input type="checkbox" checked={masquerPrix} onChange={(e) => setMasquerPrix(e.target.checked)} />
      Masquer le prix sur la fiche publique
    </label>
    <div className="sm:col-span-2">
      <Button type="submit" size="sm" icon={<Save className="h-4 w-4" />}>
        Enregistrer les capacités
      </Button>
    </div>
  </form>
);
