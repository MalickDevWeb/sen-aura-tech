import React, { useMemo } from "react";
import { PrivateShellProvider } from "./PrivateShellContext";

interface PrivateLayoutProps {
  onNavigateToPublic: () => void;
  currency: "FCFA" | "EUR";
  setCurrency: (c: "FCFA" | "EUR") => void;
  onOpenAiDrawer: () => void;
  children: React.ReactNode;
}

/**
 * Enveloppe de l'espace connecté. La mise en page visible (barre latérale, barre supérieure)
 * est le DashboardLayout partagé (src/shared/layouts), rendu par la page du tableau de bord
 * qui connaît le rôle et son menu ; ici on ne fait que fournir les services du shell.
 */
export const PrivateLayout: React.FC<PrivateLayoutProps> = ({
  onNavigateToPublic,
  currency,
  setCurrency,
  onOpenAiDrawer,
  children,
}) => {
  const shell = useMemo(
    () => ({ onNavigateToPublic, currency, setCurrency, onOpenAiDrawer }),
    [onNavigateToPublic, currency, setCurrency, onOpenAiDrawer],
  );

  return (
    <PrivateShellProvider value={shell}>
      <div className="min-h-screen bg-ink-100 font-sans text-navy-900">{children}</div>
    </PrivateShellProvider>
  );
};
