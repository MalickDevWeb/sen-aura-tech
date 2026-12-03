/** Devis officiel en PDF : répartition du budget entre développement et infrastructure. */
import type { PDFQuoteData } from "./types";

export interface QuoteBudget {
  totalBudget: number;
  devBudget: number;
  infraBudget: number;
  infraIsIncluded: boolean;
}

export function splitQuoteBudget(quote: PDFQuoteData): QuoteBudget {
  // Budget Calculations
  const totalBudget = Math.round(quote.budgetFCFA) || 560000;

  // Divide intelligently into Development & Infrastructure
  let devBudget = totalBudget;
  let infraBudget = 0;
  let infraIsIncluded = false;

  if (totalBudget >= 300000) {
    infraBudget = 60000;
    devBudget = totalBudget - infraBudget;
  } else if (totalBudget >= 150000) {
    infraBudget = 30000;
    devBudget = totalBudget - infraBudget;
  } else {
    infraIsIncluded = true;
    devBudget = totalBudget;
  }

  return { totalBudget, devBudget, infraBudget, infraIsIncluded };
}
