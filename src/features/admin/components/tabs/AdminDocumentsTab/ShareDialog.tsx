import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, Loader2, ShieldOff } from "lucide-react";
import type { AdminDocumentItem } from "@/config/system-config";
import {
  adminDocumentSharesApi,
  type AdminDocumentShare,
  type DocumentSharePermission,
} from "@/services/api/endpoints/documentShares";
import { Badge, Button, Dialog, Input, Select } from "@/shared/ui";

interface ShareDialogProps {
  doc: AdminDocumentItem | null;
  onClose: () => void;
}

const DURATION_OPTIONS = [
  { value: "24", label: "24 heures" },
  { value: "168", label: "7 jours" },
  { value: "720", label: "30 jours" },
  { value: "unlimited", label: "Illimitée (jusqu'à révocation)" },
  { value: "custom", label: "Date précise" },
];

export const ShareDialog: React.FC<ShareDialogProps> = ({ doc, onClose }) => {
  const [permission, setPermission] = useState<DocumentSharePermission>("READ_ONLY");
  const [duration, setDuration] = useState("168");
  const [customDate, setCustomDate] = useState("");
  const [shares, setShares] = useState<AdminDocumentShare[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadShares = useCallback(async () => {
    if (!doc) return;
    setLoading(true);
    const res = await adminDocumentSharesApi.list();
    setLoading(false);
    if (res.ok && Array.isArray(res.data?.shares)) {
      setShares(res.data.shares.filter((s) => s.documentId === doc.id));
    }
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    setError(null);
    setPermission("READ_ONLY");
    setDuration("168");
    setCustomDate("");
    void loadShares();
  }, [doc, loadShares]);

  const shareUrl = (token: string) =>
    typeof window !== "undefined" ? `${window.location.origin}/partage/${token}` : `/partage/${token}`;

  const copyLink = async (id: string, token: string) => {
    try {
      await navigator.clipboard.writeText(shareUrl(token));
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setError("Impossible de copier automatiquement. Copiez le lien manuellement.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc) return;
    setError(null);
    let expiresAt: string | null = null;
    let durationHours: number | null = null;
    if (duration === "custom") {
      if (!customDate) return setError("Choisissez une date d'expiration.");
      expiresAt = new Date(customDate).toISOString();
    } else if (duration !== "unlimited") {
      durationHours = Number(duration);
    }

    setCreating(true);
    const res = await adminDocumentSharesApi.create({
      documentId: doc.id,
      title: doc.title,
      fileName: doc.fileName,
      url: doc.url,
      permission,
      durationHours,
      expiresAt,
    });
    setCreating(false);
    if (!res.ok || !res.data?.share) {
      return setError(res.error || "Impossible de créer le lien de partage.");
    }
    setShares((prev) => [res.data!.share, ...prev]);
    void copyLink(res.data.share.id, res.data.share.token);
  };

  const handleRevoke = async (id: string) => {
    const res = await adminDocumentSharesApi.revoke(id);
    if (res.ok) {
      setShares((prev) => prev.map((s) => (s.id === id ? { ...s, revoked: true } : s)));
    }
  };

  return (
    <Dialog
      open={!!doc}
      onClose={onClose}
      title={doc ? `Partager « ${doc.title} »` : "Partager"}
      description="Générez un lien sécurisé avec durée de validité et droits contrôlés par le serveur."
    >
      <form onSubmit={handleCreate} className="space-y-4">
        <Select
          label="Droits accordés"
          value={permission}
          onChange={(e) => setPermission(e.target.value as DocumentSharePermission)}
          options={[
            { value: "READ_ONLY", label: "Lecture seule (aperçu sans téléchargement)" },
            { value: "DOWNLOAD", label: "Lecture + Téléchargement autorisé" },
          ]}
        />
        <Select
          label="Durée de validité"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          options={DURATION_OPTIONS}
        />
        {duration === "custom" && (
          <Input
            label="Date et heure d'expiration"
            type="datetime-local"
            required
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
          />
        )}
        {error && <p className="text-[12.5px] font-medium text-red-600">{error}</p>}
        <Button type="submit" variant="primary" fullWidth disabled={creating}>
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
          {creating ? "Création du lien..." : "Créer et copier le lien"}
        </Button>
      </form>

      <div className="mt-5 border-t border-slate-200 pt-4">
        <h4 className="mb-2 text-[13px] font-bold text-navy-900">Liens existants ({shares.length})</h4>
        {loading ? (
          <p className="text-[12.5px] text-ink-500">Chargement...</p>
        ) : shares.length === 0 ? (
          <p className="text-[12.5px] text-ink-500">Aucun lien généré pour ce document.</p>
        ) : (
          <ul className="max-h-56 space-y-2 overflow-y-auto">
            {shares.map((s) => {
              const inactive = s.revoked || s.expired;
              return (
                <li key={s.id} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[12px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={s.permission === "READ_ONLY" ? "info" : "gold"}>
                        {s.permission === "READ_ONLY" ? "Lecture seule" : "Téléchargement"}
                      </Badge>
                      {s.revoked ? (
                        <Badge tone="danger">Révoqué</Badge>
                      ) : s.expired ? (
                        <Badge tone="warning">Expiré</Badge>
                      ) : (
                        <Badge tone="success">Actif</Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-ink-500">
                      {s.expiresAt ? `Expire le ${new Date(s.expiresAt).toLocaleString("fr-FR")}` : "Sans expiration"}
                    </span>
                  </div>
                  {!inactive && (
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <code className="truncate rounded bg-white px-2 py-1 text-[11px] text-navy-900">
                        {shareUrl(s.token)}
                      </code>
                      <div className="flex shrink-0 gap-1">
                        <Button type="button" variant="outline" size="sm" onClick={() => void copyLink(s.id, s.token)}>
                          {copiedId === s.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleRevoke(s.id)}
                          title="Révoquer ce lien"
                        >
                          <ShieldOff className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Dialog>
  );
};
