import React from "react";
import { Button } from "@/shared/ui";

export interface RegistrationAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "ghost" | "outline";
}

export const CourseRegistrationActions: React.FC<{ actions: RegistrationAction[] }> = ({ actions }) =>
  actions.length ? (
    <div className="flex flex-col-reverse gap-2 sm:flex-row">
      {actions.map((action) => (
        <Button key={action.label} variant={action.variant ?? "primary"} size="lg" onClick={action.onClick}>
          {action.label}
        </Button>
      ))}
    </div>
  ) : (
    <p className="text-[13px] text-ink-500">Aucun canal d'inscription n'est disponible pour le moment.</p>
  );
