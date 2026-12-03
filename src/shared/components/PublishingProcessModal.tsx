/**
 * Suivi de publication d'une fiche (produit, formation, service) dans le Dialog partagé.
 * Les étapes reflètent l'état RÉEL de l'appel API transmis par le formulaire :
 *   status "publishing" → enregistrement en cours ; "success" → en ligne ; "error" → échec + message.
 * Sans `status` (anciens appelants qui n'ouvrent la fenêtre qu'après succès), on affiche « success ».
 */
import React from "react";
import { AlertCircle, Check, Loader2, Package } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Dialog } from "@/shared/ui";

export type PublishStatus = "publishing" | "success" | "error";

export interface PublishingProcessModalProps {
  isOpen: boolean;
  onClose: () => void;
  productData: {
    title: string;
    category?: string;
    priceFCFA?: number | string;
    mainMediaUrl?: string;
    mediaType?: "image" | "video";
    sku?: string;
    type?: "product" | "course" | "service";
  } | null;
  onViewProduct?: () => void;
  status?: PublishStatus;
  /** Message d'erreur renvoyé par l'API */
  error?: string;
  /** Libellé du bouton principal en cas de succès */
  viewLabel?: string;
  /** Libellé du bouton secondaire en cas de succès */
  againLabel?: string;
}

const KIND = {
  product: { noun: "produit", place: "la boutique" },
  course: { noun: "module", place: "l'Academy" },
  service: { noun: "service", place: "la marketplace" },
};

export const PublishingProcessModal: React.FC<PublishingProcessModalProps> = ({
  isOpen,
  onClose,
  productData,
  onViewProduct,
  status = "success",
  error,
  viewLabel,
  againLabel,
}) => {
  if (!productData) return null;
  const kind = KIND[productData.type ?? "product"];

  // 0 = médias, 1 = enregistrement, 2 = mise en ligne
  const steps = [
    {
      label: "Médias téléversés",
      desc: productData.mainMediaUrl ? "Fichiers hébergés sur Cloudinary" : "Aucun média joint",
    },
    {
      label: "Enregistrement",
      desc: status === "error" ? error || "L'enregistrement a échoué." : "Sauvegarde de la fiche sur le serveur",
    },
    { label: `Visible sur ${kind.place}`, desc: "Disponible pour les clients" },
  ];
  const stateOf = (i: number): "done" | "active" | "error" | "todo" => {
    if (i === 0) return "done";
    if (status === "success") return "done";
    if (i === 1) return status === "error" ? "error" : "active";
    return "todo";
  };

  const title =
    status === "success"
      ? `Votre ${kind.noun} est en ligne`
      : status === "error"
        ? "Publication interrompue"
        : "Publication en cours…";
  const busy = status === "publishing";
  const price = Number(productData.priceFCFA);

  return (
    <Dialog
      open={isOpen}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="md"
      footer={
        status === "success" ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              {againLabel || `Publier un autre ${kind.noun}`}
            </Button>
            {onViewProduct && <Button onClick={onViewProduct}>{viewLabel || "Voir mon catalogue"}</Button>}
          </>
        ) : status === "error" ? (
          <Button onClick={onClose}>Corriger et réessayer</Button>
        ) : undefined
      }
    >
      <div className="flex items-center gap-4 rounded-2xl border border-ink-100 bg-ink-50 p-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white">
          {productData.mainMediaUrl ? (
            productData.mediaType === "video" ? (
              <video src={productData.mainMediaUrl} className="h-full w-full object-cover" muted playsInline />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={productData.mainMediaUrl}
                alt=""
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            )
          ) : (
            <Package className="h-6 w-6 text-ink-400" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          {productData.category && (
            <p className="truncate text-[12px] font-semibold text-gold-700">{productData.category}</p>
          )}
          <p className="truncate text-[15px] font-bold text-navy-900">{productData.title}</p>
          <p className="text-[13px] font-semibold text-navy-900">
            {price > 0 ? formatCurrency(price) : price === 0 ? "Gratuit" : "Sur devis"}
          </p>
        </div>
      </div>

      <ol className="mt-5 space-y-0" aria-live="polite">
        {steps.map((s, i) => {
          const st = stateOf(i);
          const last = i === steps.length - 1;
          return (
            <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
              {!last && (
                <span
                  className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${st === "done" ? "bg-success-500" : "bg-ink-100"}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
                  st === "done"
                    ? "bg-success-500 text-on-strong"
                    : st === "active"
                      ? "bg-gold-500 text-navy-950"
                      : st === "error"
                        ? "bg-danger-500 text-on-strong"
                        : "bg-ink-100 text-ink-500"
                }`}
              >
                {st === "done" ? (
                  <Check className="h-4 w-4" />
                ) : st === "active" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : st === "error" ? (
                  <AlertCircle className="h-4 w-4" />
                ) : (
                  i + 1
                )}
              </span>
              <div className="min-w-0 pt-1">
                <p className={`text-[14px] font-semibold ${st === "todo" ? "text-ink-500" : "text-navy-900"}`}>
                  {s.label}
                </p>
                <p className={`text-[12.5px] ${st === "error" ? "text-danger-500" : "text-ink-600"}`}>{s.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Dialog>
  );
};

export default PublishingProcessModal;
