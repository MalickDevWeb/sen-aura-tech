import React from "react";
import type { PoleType } from "@/services/api/contracts";
import { PolePage } from "../components/pole/PolePage";
import { POLES } from "../components/pole/poles";

/** Props historiques conservées pour App.tsx ; la page lit devis et devise via useSiteNav(). */
export interface ConseilPageProps {
  onOpenQuoteModal?: (pole?: PoleType, title?: string) => void;
  currency?: "FCFA" | "EUR";
}

export const ConseilPage: React.FC<ConseilPageProps> = () => <PolePage data={POLES.conseil} />;
