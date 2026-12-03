import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, ButtonSize, ButtonVariant } from "@/shared/ui";

/** Copie un lien dans le presse-papiers et confirme « Copié » pendant 2,5 s. */
export const CopyLinkButton: React.FC<{
  value: string;
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}> = ({ value, label = "Copier le lien", variant = "primary", size = "md", className }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copiez ce lien :", value);
    }
  };
  return (
    <Button
      variant={variant}
      size={size}
      onClick={copy}
      icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      className={className}
      aria-live="polite"
    >
      {copied ? "Copié !" : label}
    </Button>
  );
};
