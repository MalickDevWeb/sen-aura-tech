import React from "react";
import { Ban, ClipboardCheck, Eye, MessageCircle, Sparkles, Trash2 } from "lucide-react";
import type { QuoteRequestDTO } from "@/services/api/contracts";
import type { DataTableAction } from "@/shared/ui/DataTable/types";
import { allowIf } from "../../../hooks/teamGate";
import { canCancelQuote, canDeleteQuote, type useQuoteCancellation } from "./useQuoteCancellation";
import { canStartReview, isPending, waLink } from "./helpers";

interface QuoteActionPermissions {
  edit: boolean;
  cancel: boolean;
  admin: boolean;
}

interface QuoteActionsOptions {
  can: QuoteActionPermissions;
  cancellation: Pick<ReturnType<typeof useQuoteCancellation>, "askCancel" | "remove">;
  setSelectedQuoteForProposal: (quote: QuoteRequestDTO) => void;
  setDetail: (quote: QuoteRequestDTO) => void;
  startReview: (quote: QuoteRequestDTO) => void;
}

export function quoteActions({
  can,
  cancellation,
  setSelectedQuoteForProposal,
  setDetail,
  startReview,
}: QuoteActionsOptions): DataTableAction<QuoteRequestDTO>[] {
  return [
    allowIf(can.edit, {
      label: (quote) => (isPending(quote) ? "Chiffrer" : "Modifier"),
      icon: <Sparkles className="h-4 w-4" />,
      tone: "primary",
      hidden: (quote) => quote.status === "ANNULE",
      onClick: (quote) => setSelectedQuoteForProposal(quote),
    }),
    allowIf(can.edit, {
      label: "Mettre en étude",
      icon: <ClipboardCheck className="h-4 w-4" />,
      hidden: (quote) => !canStartReview(quote),
      onClick: (quote) => void startReview(quote),
    }),
    { label: "Détail", icon: <Eye className="h-4 w-4" />, onClick: (quote) => setDetail(quote) },
    {
      label: "WhatsApp",
      icon: <MessageCircle className="h-4 w-4" />,
      href: waLink,
      hidden: (quote) => !quote.userPhone,
      onClick: () => {},
    },
    allowIf(can.cancel, {
      label: "Annuler ce devis accepté",
      icon: <Ban className="h-4 w-4" />,
      tone: "danger",
      hidden: (quote) => !canCancelQuote(quote),
      onClick: (quote) => cancellation.askCancel(quote),
    }),
    allowIf(can.admin, {
      label: "Supprimer",
      icon: <Trash2 className="h-4 w-4" />,
      tone: "danger",
      hidden: (quote) => !canDeleteQuote(quote),
      onClick: cancellation.remove,
    }),
  ];
}
