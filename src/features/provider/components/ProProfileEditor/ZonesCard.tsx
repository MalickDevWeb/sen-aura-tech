import React, { useCallback, useState } from "react";
import { CheckCircle2, MapPin, Plus, X } from "lucide-react";
import { Button, Card, CardHeader, Dialog, Notice, Select } from "@/shared/ui";
import { AVAILABLE_REGIONS } from "../../hooks/useProDashboard";

interface ZonesCardProps {
  zones: string[];
  /** Enregistre la nouvelle liste ; renvoie un message d'erreur ou null. */
  onSave: (next: string[]) => Promise<string | null>;
  onRemove: (zone: string) => void;
}

/** Zones d'intervention du prestataire, avec la fenêtre d'ajout. */
export const ZonesCard: React.FC<ZonesCardProps> = ({ zones, onSave, onRemove }) => {
  const [zoneOpen, setZoneOpen] = useState(false);
  const [zoneChoice, setZoneChoice] = useState("");
  const [zoneSaving, setZoneSaving] = useState(false);
  const [zoneError, setZoneError] = useState("");
  const closeZone = useCallback(() => setZoneOpen(false), []);
  const setOpen = (open: boolean) => {
    setZoneError("");
    setZoneOpen(open);
  };

  const addZone = async () => {
    if (!zoneChoice) return;
    setZoneSaving(true);
    setZoneError("");
    const err = await onSave(Array.from(new Set([...zones, zoneChoice])));
    setZoneSaving(false);
    if (err) return setZoneError(err);
    setZoneChoice("");
    setZoneOpen(false);
  };

  return (
    <>
      <Card>
        <CardHeader
          title="Mes zones d'intervention"
          action={
            <Button
              size="sm"
              variant="soft"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setZoneError("");
                setZoneOpen(true);
              }}
            >
              Ajouter une zone
            </Button>
          }
        />
        {zones.length === 0 ? (
          <p className="text-[13.5px] text-ink-600">
            Ajoutez les villes et quartiers où vous intervenez pour recevoir les demandes proches.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {zones.map((z) => (
              <li
                key={z}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white py-1 pl-3 pr-1 text-[13px] font-semibold text-navy-900"
              >
                <MapPin className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                {z}
                <button
                  type="button"
                  onClick={() => onRemove(z)}
                  aria-label={`Retirer ${z}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100 hover:text-danger-500"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Dialog
        open={zoneOpen}
        onClose={closeZone}
        size="sm"
        title="Ajouter une zone"
        description="Choisissez une ville ou un quartier où vous intervenez."
        footer={
          <>
            <Button variant="ghost" onClick={closeZone}>
              Annuler
            </Button>
            <Button
              onClick={addZone}
              loading={zoneSaving}
              disabled={!zoneChoice}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              Ajouter
            </Button>
          </>
        }
      >
        {zoneError && (
          <Notice tone="error" className="mb-3">
            {zoneError}
          </Notice>
        )}
        <Select
          label="Zone"
          placeholder="Sélectionner…"
          options={AVAILABLE_REGIONS.filter((r) => !zones.includes(r)).map((r) => ({ value: r, label: r }))}
          value={zoneChoice}
          onChange={(e) => setZoneChoice(e.target.value)}
        />
      </Dialog>
    </>
  );
};
