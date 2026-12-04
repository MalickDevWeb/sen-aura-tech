/**
 * Administration → Visuels du site : remplacer (import Cloudinary puis publication), retirer, brouillons de la
 * personne connectée, restauration et suppression définitive (ADMIN, code PIN). Le site public suit aussitôt
 * (rememberSiteVisual / forgetSiteVisual).
 */
import { useCallback, useEffect, useState } from "react";
import { SITE_VISUAL_FOLDER, SITE_VISUAL_MIME_TYPES, siteVisualSlot } from "@/domains/contenu";
import type { VisualDraftDTO } from "@/services/api/contract/domains/site-visuals";
import { siteVisualsApi } from "@/services/api/endpoints/site-visuals";
import { uploadToCloudinary } from "@/services/api/cloudinary";
import { confirmAction, forgetSiteVisual, hydrateSiteVisuals, rememberSiteVisual } from "@/shared/shell";

export type Flash = { tone: "success" | "error"; text: string } | null;
export interface PurgeOutcome {
  ok: boolean;
  status: number;
  error?: string;
}

const ACCEPTED: readonly string[] = SITE_VISUAL_MIME_TYPES;

export function useVisualsAdmin() {
  const [drafts, setDrafts] = useState<VisualDraftDTO[]>([]);
  const [draftsLoading, setDraftsLoading] = useState(true);
  const [draftsError, setDraftsError] = useState<string | null>(null);
  /** Emplacement ou brouillon en cours de traitement */
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ slot: string; percent: number } | null>(null);
  const [flash, setFlash] = useState<Flash>(null);

  const loadDrafts = useCallback(async () => {
    setDraftsLoading(true);
    const res = await siteVisualsApi.drafts();
    if (res.ok && res.data) {
      setDrafts(res.data.drafts);
      setDraftsError(null);
    } else setDraftsError(res.error || "Brouillons indisponibles.");
    setDraftsLoading(false);
  }, []);

  useEffect(() => {
    void hydrateSiteVisuals();
    void loadDrafts();
  }, [loadDrafts]);

  const keepDraft = (d?: VisualDraftDTO) => d && setDrafts((prev) => [d, ...prev.filter((x) => x.id !== d.id)]);
  const label = (slot: string) => siteVisualSlot(slot)?.label ?? slot;

  const replace = async (slot: string, file: File) => {
    setFlash(null);
    if (!ACCEPTED.includes(file.type.toLowerCase())) {
      setFlash({ tone: "error", text: "Formats acceptés : JPEG, PNG, WebP ou GIF (animé ou non)." });
      return;
    }
    setBusy(slot);
    setProgress({ slot, percent: 0 });
    const up = await uploadToCloudinary(file, SITE_VISUAL_FOLDER, "image", (percent) => setProgress({ slot, percent }));
    setProgress(null);
    if (!up.success || !up.secure_url) {
      setBusy(null);
      setFlash({ tone: "error", text: `Import impossible : ${up.message || "réessayez."}` });
      return;
    }
    const res = await siteVisualsApi.replace(slot, { url: up.secure_url });
    setBusy(null);
    if (!res.ok || !res.data) {
      setFlash({ tone: "error", text: res.error || "Le visuel n'a pas été publié." });
      return;
    }
    rememberSiteVisual(res.data.visual);
    keepDraft(res.data.draft);
    setFlash({
      tone: "success",
      text: `${label(slot)} : nouveau visuel en ligne.${res.data.draft ? " L'ancien est dans vos brouillons." : ""}`,
    });
  };

  const remove = async (slot: string) => {
    setFlash(null);
    const ok = await confirmAction({
      title: "Retirer ce visuel ?",
      message: `${label(slot)} : le site reprend le visuel d'origine. Celui-ci ira dans vos brouillons, d'où vous pourrez le remettre en place.`,
      confirmText: "Retirer",
      type: "warning",
    });
    if (!ok) return;
    setBusy(slot);
    const res = await siteVisualsApi.remove(slot);
    setBusy(null);
    if (!res.ok || !res.data) {
      setFlash({ tone: "error", text: res.error || "Le visuel n'a pas été retiré." });
      return;
    }
    forgetSiteVisual(slot);
    keepDraft(res.data.draft);
    setFlash({
      tone: "success",
      text: `${label(slot)} : visuel d'origine rétabli. Le retiré est dans vos brouillons.`,
    });
  };

  const restore = async (draft: VisualDraftDTO) => {
    setFlash(null);
    setBusy(draft.id);
    const res = await siteVisualsApi.restore(draft.id);
    setBusy(null);
    if (!res.ok || !res.data) {
      setFlash({ tone: "error", text: res.error || "Le brouillon n'a pas été remis en place." });
      return;
    }
    rememberSiteVisual(res.data.visual);
    setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
    keepDraft(res.data.draft);
    setFlash({ tone: "success", text: `${label(draft.slot)} : brouillon remis en ligne.` });
  };

  const purge = async (draft: VisualDraftDTO, pin: string): Promise<PurgeOutcome> => {
    const res = await siteVisualsApi.purge(draft.id, pin);
    if (res.ok) {
      setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
      setFlash({ tone: "success", text: `${label(draft.slot)} : brouillon supprimé définitivement.` });
    }
    return { ok: res.ok, status: res.status, error: res.error ?? undefined };
  };

  return { drafts, draftsLoading, draftsError, loadDrafts, busy, progress, flash, replace, remove, restore, purge };
}

export type VisualsAdmin = ReturnType<typeof useVisualsAdmin>;
