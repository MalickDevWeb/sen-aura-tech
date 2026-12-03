import { useState } from "react";
import { UserRole } from "@/services/api/contracts";

export const useDashboardTabs = (role: UserRole) => {
  const [clientTab, setClientTab] = useState<string>("overview");
  const [proTab, setProTab] = useState<string>("overview");
  const [formateurTab, setFormateurTab] = useState<string>("courses");
  const [vendeurTab, setVendeurTab] = useState<string>("stock");
  const [adminTab, setAdminTab] = useState<string>("quotes");
  const [ambassadorTab, setAmbassadorTab] = useState<string>("overview");

  const isFirstTab =
    (role === "CLIENT" && clientTab === "overview") ||
    (role === "PROFESSIONAL" && proTab === "overview") ||
    (role === "FORMATEUR" && formateurTab === "courses") ||
    (role === "VENDEUR" && vendeurTab === "stock") ||
    (role === "ADMIN" && adminTab === "overview");

  return {
    clientTab,
    setClientTab,
    proTab,
    setProTab,
    formateurTab,
    setFormateurTab,
    vendeurTab,
    setVendeurTab,
    adminTab,
    setAdminTab,
    ambassadorTab,
    setAmbassadorTab,
    isFirstTab,
  };
};
