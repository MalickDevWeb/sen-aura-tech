import React from "react";
import { AlertTriangle } from "lucide-react";

/**
 * Message d'erreur global de la fenêtre de connexion.
 * Masqué quand le même message est déjà affiché sous un champ (lié par aria-describedby).
 */
export const AuthErrorAlert: React.FC<{ error: string; fieldErrors?: Record<string, string> }> = ({
  error,
  fieldErrors = {},
}) => {
  if (!error || Object.values(fieldErrors).includes(error)) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-danger-500/30 bg-danger-500/5 px-3.5 py-3 text-[13px] font-medium text-danger-500"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="leading-snug">{error}</span>
    </div>
  );
};
