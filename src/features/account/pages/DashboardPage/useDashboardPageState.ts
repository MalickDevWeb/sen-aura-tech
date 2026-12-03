import { useState } from "react";
import { sessionData } from "@/shared/shell";
import type { ConfirmConfig } from "@/shared/components/ActionConfirmModal";
import type { QuoteRequestDTO } from "@/services/api/contracts";

/** État local de la page (actions, fenêtres, filtres de l'admin). */
export function useDashboardPageState() {
  // Local state for actions/modals
  const [acceptedMissions, setAcceptedMissions] = useState<string[]>([]);
  const [availableMissionCount, setAvailableMissionCount] = useState(0);
  const [issuedCertificates, setIssuedCertificates] = useState<string[]>([]);
  const [selectedCoursePreview, setSelectedCoursePreview] = useState<any | null>(null);
  const [formateurBalance, setFormateurBalance] = useState(0);
  const [selectedCertStudent, setSelectedCertStudent] = useState<any | null>(null);
  const [selectedVendorProductForMedia, setSelectedVendorProductForMedia] = useState<any | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig | null>(null);

  // Admin specifics
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState<string>("TOUS");
  const [adminQuotes, setAdminQuotes] = useState<QuoteRequestDTO[]>(sessionData.quotes);
  const [adminQuoteFilter, setAdminQuoteFilter] = useState<string>("ALL");
  const [selectedQuoteForProposal, setSelectedQuoteForProposal] = useState<QuoteRequestDTO | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [proSearch, setProSearch] = useState("");

  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    message: string;
    placeholder?: string;
    defaultValue?: string;
    resolve: (v: string | undefined) => void;
  } | null>(null);

  const askPrompt = (
    title: string,
    message: string,
    placeholder?: string,
    defaultValue?: string,
  ): Promise<string | undefined> => {
    return new Promise((resolve) =>
      setPromptConfig({ title, message, placeholder, defaultValue: defaultValue || "", resolve }),
    );
  };

  return {
    acceptedMissions,
    setAcceptedMissions,
    availableMissionCount,
    setAvailableMissionCount,
    issuedCertificates,
    setIssuedCertificates,
    selectedCoursePreview,
    setSelectedCoursePreview,
    formateurBalance,
    setFormateurBalance,
    selectedCertStudent,
    setSelectedCertStudent,
    selectedVendorProductForMedia,
    setSelectedVendorProductForMedia,
    confirmConfig,
    setConfirmConfig,
    userSearch,
    setUserSearch,
    userRoleFilter,
    setUserRoleFilter,
    adminQuotes,
    setAdminQuotes,
    adminQuoteFilter,
    setAdminQuoteFilter,
    selectedQuoteForProposal,
    setSelectedQuoteForProposal,
    productSearch,
    setProductSearch,
    proSearch,
    setProSearch,
    promptConfig,
    setPromptConfig,
    askPrompt,
  };
}

export type DashboardPageState = ReturnType<typeof useDashboardPageState>;
