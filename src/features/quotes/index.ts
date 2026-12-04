/** API publique du feature « Devis ». */
export * from "./components/QuoteModal";
export {
  finalizeQuoteDraft,
  sendQuoteRequest,
  upsertSessionQuote,
  type QuoteSubmitOutcome,
} from "./services/quoteSubmission";
export { capturePartnerFromUrl, readPartnerReferrer } from "./services/partnerReferral";
