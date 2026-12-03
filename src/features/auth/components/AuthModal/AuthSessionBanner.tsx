import React from "react";
import { getSession, sessionActions } from "@/shared/shell";
import { LogOut, UserCheck } from "lucide-react";
import { Button } from "@/shared/ui/Button";

/** Rappel de la session ouverte, avec bouton de déconnexion. */
export const AuthSessionBanner: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-ink-200 bg-ink-50 p-3">
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-900">
        <UserCheck className="h-4.5 w-4.5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13.5px] font-semibold text-navy-900">{getSession().user.fullName}</p>
        <p className="truncate text-[12px] text-ink-600">
          {getSession().user.role} • {getSession().user.phone}
        </p>
      </div>
    </div>
    <Button
      variant="ghost"
      size="sm"
      icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
      className="shrink-0"
      onClick={() => {
        sessionActions.logout();
        onClose();
      }}
    >
      Déconnexion
    </Button>
  </div>
);
