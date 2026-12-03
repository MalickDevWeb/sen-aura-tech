import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/shared/state/theme";

/** Bouton de bascule clair / sombre (en-tête public, barre du tableau de bord, menu mobile). */
export const ThemeToggle: React.FC<{ className?: string; withLabel?: boolean }> = ({ className = "", withLabel }) => {
  const [theme, toggle] = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Passer en mode clair" : "Passer en mode sombre";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={dark}
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full text-navy-900 transition-colors hover:bg-ink-100 ${withLabel ? "px-3 text-[13px] font-semibold" : "w-10"} ${className}`}
    >
      {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      {withLabel && <span>{dark ? "Mode clair" : "Mode sombre"}</span>}
    </button>
  );
};
