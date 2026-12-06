import React, { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { CheckCircle2, FileText } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Button, Dialog } from "@/shared/ui";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

interface CelebrationOverlayProps {
  orderId: string;
  totalFCFA: number;
  customerName?: string;
  customerPhone?: string;
  paymentMethod?: string;
  deliveryCity?: string;
  currency: "FCFA" | "EUR";
  items?: Array<{
    description?: string;
    title?: string;
    quantity?: number;
    unitPriceFCFA?: number;
    priceFCFA?: number;
    totalFCFA?: number;
  }>;
  onClose: () => void;
  /** Étape de paiement (PaymentStep) : affichée sous le reçu ; la fenêtre ne se ferme plus toute seule. */
  payment?: React.ReactNode;
}

/** Durée avant fermeture automatique (suspendue au survol ou dès que l'utilisateur interagit). */
const AUTO_DISMISS_SECONDS = 15;

/** Couleurs de la charte lues dans les tokens CSS (aucune valeur codée en dur). */
function brandColors(): string[] {
  const css = getComputedStyle(document.documentElement);
  return ["--color-navy-900", "--color-gold-500", "--color-gold-300", "--color-navy-400"]
    .map((v) => css.getPropertyValue(v).trim())
    .filter(Boolean);
}

/** Confirmation de commande : confettis discrets aux couleurs de la marque, reçu, accès à la facture. */
export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  orderId,
  totalFCFA,
  customerName,
  customerPhone,
  paymentMethod = "Wave / Orange Money",
  deliveryCity,
  currency,
  items,
  onClose,
  payment,
}) => {
  const [remaining, setRemaining] = useState(AUTO_DISMISS_SECONDS);
  const [paused, setPaused] = useState(false);
  const [kept, setKept] = useState(!!payment);
  const handleClose = useStableHandler(onClose);
  const closedRef = useRef(false);

  // Une seule salve de confettis ; rien si l'utilisateur préfère réduire les animations.
  useEffect(() => {
    const colors = brandColors();
    confetti({
      particleCount: 90,
      spread: 70,
      startVelocity: 38,
      scalar: 0.9,
      ticks: 160,
      origin: { y: 0.35 },
      zIndex: 100,
      colors: colors.length ? colors : undefined,
      disableForReducedMotion: true,
    });
    return () => {
      confetti.reset();
    };
  }, []);

  // Compte à rebours de fermeture automatique.
  useEffect(() => {
    if (paused || kept) return;
    if (remaining <= 0) {
      if (!closedRef.current) {
        closedRef.current = true;
        handleClose();
      }
      return;
    }
    const t = window.setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => window.clearTimeout(t);
  }, [remaining, paused, kept, handleClose]);

  const openInvoice = () => {
    const open = (window as any).__openOfficialInvoice;
    if (typeof open !== "function") return;
    const formattedItems =
      items && items.length > 0
        ? items.map((it) => {
            const quantity = it.quantity || 1;
            const unit = it.unitPriceFCFA || it.priceFCFA || (it.totalFCFA ? Math.round(it.totalFCFA / quantity) : 0);
            return {
              description: it.title || it.description || "Article boutique SEN AURA TECH",
              quantity,
              unitPriceFCFA: unit,
              totalFCFA: it.totalFCFA || unit * quantity,
            };
          })
        : [{ description: "Commande matériel & équipements", quantity: 1, unitPriceFCFA: totalFCFA, totalFCFA }];

    open({
      invoiceNumber: `FAC-${orderId}`,
      transactionRef: orderId,
      documentType: "BOUTIQUE",
      paymentStatus: "EN_ATTENTE",
      clientInfo: { name: customerName || "Client", phone: customerPhone || "", address: deliveryCity },
      items: formattedItems,
      subtotalFCFA: totalFCFA,
      vatRate: 0,
      vatFCFA: 0,
      totalFCFA,
      paymentMethod,
    });
    // Une seule fenêtre à la fois : la facture remplace la confirmation.
    handleClose();
  };

  const prenom = customerName?.trim().split(/\s+/)[0];
  const ville = deliveryCity ? deliveryCity.charAt(0).toUpperCase() + deliveryCity.slice(1) : "";
  const details = [ville && `Livraison : ${ville}`, customerPhone && `suivi au ${customerPhone}`].filter(Boolean);

  return (
    <Dialog open onClose={handleClose} size="md" ariaLabel="Commande enregistrée">
      <div
        className="space-y-5 pt-1"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onKeyDown={() => setKept(true)}
        onPointerDown={() => setKept(true)}
      >
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-500/10">
            <CheckCircle2 className="h-6 w-6 text-success-500" aria-hidden="true" />
          </span>
          <h2 className="mt-3 font-display text-[20px] font-extrabold text-navy-900">
            {prenom ? `Merci ${prenom}, commande enregistrée !` : "Commande enregistrée !"}
          </h2>
          <p className="mt-1 text-[13.5px] text-ink-600">
            {payment ? "Réglez maintenant pour lancer la livraison." : "Finalisez le paiement sur WhatsApp."}
          </p>
        </div>

        {/* Le ticket : référence et montant d'un coup d'œil, livraison en une ligne. */}
        <div className="rounded-2xl border border-ink-100 bg-ink-50 px-4 py-3">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-500">Référence</p>
              <p className="truncate font-bold text-navy-900">{orderId}</p>
            </div>
            <p className="shrink-0 font-display text-[20px] font-extrabold text-navy-900">
              {formatCurrency(totalFCFA, currency)}
            </p>
          </div>
          {details.length > 0 && (
            <p className="mt-2 border-t border-ink-100 pt-2 text-[12.5px] text-ink-600">
              {details.join(" · ")} · 24 à 48 h après paiement
            </p>
          )}
        </div>

        {payment}

        <div className="flex items-center justify-center gap-1 sm:justify-end">
          <Button variant="ghost" size="sm" icon={<FileText className="h-4 w-4" />} onClick={openInvoice}>
            Facture
          </Button>
          <Button variant="ghost" size="sm" onClick={handleClose} data-autofocus>
            Continuer mes achats
          </Button>
        </div>

        {!kept && (
          <div>
            <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-ink-100">
              <div
                className="h-full rounded-full bg-gold-500 transition-[width] duration-1000 ease-linear"
                style={{ width: `${(remaining / AUTO_DISMISS_SECONDS) * 100}%` }}
              />
            </div>
            <p className="mt-1.5 text-center text-[12px] text-ink-500">
              {paused ? "Fermeture automatique en pause" : `Fermeture automatique dans ${remaining} s`}
            </p>
          </div>
        )}
      </div>
    </Dialog>
  );
};
