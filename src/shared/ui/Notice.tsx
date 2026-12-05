/**
 * Bandeau de retour en ligne (succès, erreur, information, avertissement) — sans popup.
 *   <Notice tone="error" onClose={…}>Message</Notice>
 *   const { notify, noticeEl } = useNotice(5000); notify("success", "Enregistré.");
 * Une seule implémentation pour tous les espaces : ne pas recréer de bandeau dans un module.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type NoticeTone = "success" | "error" | "info" | "warning";

const TONES: Record<NoticeTone, { box: string; icon: React.ReactNode }> = {
  success: {
    box: "border-success-500/30 bg-success-500/10",
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-success-500" aria-hidden="true" />,
  },
  error: {
    box: "border-danger-500/30 bg-danger-500/10",
    icon: <AlertCircle className="h-5 w-5 shrink-0 text-danger-500" aria-hidden="true" />,
  },
  info: {
    box: "border-navy-100 bg-navy-50",
    icon: <Info className="h-5 w-5 shrink-0 text-navy-700" aria-hidden="true" />,
  },
  warning: {
    box: "border-gold-200 bg-gold-50",
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />,
  },
};

export interface NoticeProps {
  tone?: NoticeTone;
  /** Titre en gras au-dessus du message */
  title?: React.ReactNode;
  children?: React.ReactNode;
  /** Bouton(s) à droite du message (ex. « Réessayer ») */
  action?: React.ReactNode;
  /** Affiche une croix de fermeture */
  onClose?: () => void;
  className?: string;
}

export const Notice: React.FC<NoticeProps> = ({ tone = "info", title, children, action, onClose, className = "" }) => (
  <div
    role={tone === "error" ? "alert" : "status"}
    className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-[13.5px] text-navy-900 ${TONES[tone].box} ${className}`}
  >
    {TONES[tone].icon}
    <div className="min-w-0 flex-1 self-center">
      {title && <p className="font-bold">{title}</p>}
      {children}
    </div>
    {action && <div className="flex shrink-0 items-center gap-2 self-center">{action}</div>}
    {onClose && (
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer le message"
        className="-m-1 shrink-0 rounded-full p-1 text-ink-500 transition-colors hover:bg-white hover:text-navy-900"
      >
        <X className="h-4 w-4" />
      </button>
    )}
  </div>
);

export interface NoticeState {
  tone: NoticeTone;
  text: React.ReactNode;
  /** Bouton à droite du message (ex. « Prévenir sur WhatsApp ») : le bandeau reste alors affiché. */
  action?: React.ReactNode;
}

/**
 * Retour d'action en ligne. `autoHideMs` (optionnel) efface le message après ce délai.
 * Renvoie `noticeEl` (le bandeau prêt à placer, ou null) et `notify(tone, texte, action?)` ; avec une action, le
 * bandeau ne s'efface pas tout seul (l'admin a le temps de cliquer).
 */
export function useNotice(autoHideMs?: number) {
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(null);
  }, []);

  const notify = useCallback(
    (tone: NoticeTone, text: React.ReactNode, action?: React.ReactNode) => {
      setNotice({ tone, text, action });
      if (timer.current) clearTimeout(timer.current);
      if (autoHideMs && !action) timer.current = setTimeout(() => setNotice(null), autoHideMs);
    },
    [autoHideMs],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const noticeEl = notice ? (
    <Notice tone={notice.tone} onClose={clear} action={notice.action}>
      {notice.text}
    </Notice>
  ) : null;

  return { notice, notify, clear, noticeEl };
}
