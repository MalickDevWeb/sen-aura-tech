import React from "react";
import { BadgeCheck, Clock3, MessageSquareWarning, ShieldAlert } from "lucide-react";
import { Card } from "@/shared/ui";

export type ApplicationStatusTone = "pending" | "action" | "valid" | "closed";

const TONES: Record<ApplicationStatusTone, { icon: React.ReactNode; tile: string }> = {
  pending: { icon: <Clock3 className="h-5 w-5" />, tile: "bg-navy-50 text-navy-700" },
  action: { icon: <MessageSquareWarning className="h-5 w-5" />, tile: "bg-gold-50 text-gold-700" },
  valid: { icon: <BadgeCheck className="h-5 w-5" />, tile: "bg-success-500/10 text-success-500" },
  closed: { icon: <ShieldAlert className="h-5 w-5" />, tile: "bg-ink-100 text-ink-600" },
};

interface ApplicationStatusCardProps {
  tone: ApplicationStatusTone;
  /** Programme concerné (« Candidature ambassadeur »…) */
  label: string;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}

/** Carte « où en est ma candidature ? » de l'espace client (ambassadeur, partenaire). */
export const ApplicationStatusCard: React.FC<ApplicationStatusCardProps> = ({
  tone,
  label,
  title,
  children,
  action,
}) => (
  <Card as="section" aria-label={label}>
    <div className="flex items-start gap-3">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TONES[tone].tile}`}>
        {TONES[tone].icon}
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-500">{label}</p>
        <h3 className="mt-0.5 text-[16px] font-bold text-navy-900">{title}</h3>
      </div>
    </div>
    {children && <div className="mt-2 text-[13.5px] leading-relaxed text-ink-600">{children}</div>}
    {action && <div className="mt-4">{action}</div>}
  </Card>
);
