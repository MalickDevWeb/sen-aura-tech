/** Pilotage du site : état en ligne / maintenance et message affiché aux visiteurs. */
import React from "react";
import { Construction, Power } from "lucide-react";
import { Button, Card, Textarea } from "@/shared/ui";
import type { FieldErrors } from "@/shared/validation";

interface MaintenanceCardProps {
  maintenance: boolean;
  savedMessage: string;
  message: string;
  setMessage: (v: string) => void;
  errors: FieldErrors;
  clearError: (field: string) => void;
  saveMessage: (e: React.FormEvent) => void;
  setMaintenance: (on: boolean) => Promise<void>;
  setConfirmMaintenance: (open: boolean) => void;
  /** Membre de l'équipe sans contenu.site × modifier : boutons masqués, message en lecture seule */
  readOnly?: boolean;
}

export const MaintenanceCard: React.FC<MaintenanceCardProps> = ({
  maintenance,
  savedMessage,
  message,
  setMessage,
  errors,
  clearError,
  saveMessage,
  setMaintenance,
  setConfirmMaintenance,
  readOnly,
}) => (
  <Card className={maintenance ? "border-2 border-gold-500" : ""}>
    <div className="flex flex-wrap items-center gap-4">
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${maintenance ? "bg-gold-500 text-navy-950" : "bg-success-500/10 text-success-500"}`}
      >
        {maintenance ? <Construction className="h-6 w-6" /> : <Power className="h-6 w-6" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-extrabold text-navy-900">
          {maintenance ? "Site en maintenance" : "Site en ligne"}
        </p>
        <p className="text-[13.5px] text-ink-600">
          {maintenance
            ? "Les visiteurs voient la page de maintenance. Les administrateurs gardent l'accès."
            : "Tous les visiteurs ont accès au site."}
        </p>
      </div>
      {readOnly ? null : maintenance ? (
        <Button variant="secondary" icon={<Power className="h-4 w-4" />} onClick={() => void setMaintenance(false)}>
          Remettre en ligne
        </Button>
      ) : (
        <Button
          variant="outline"
          icon={<Construction className="h-4 w-4" />}
          onClick={() => setConfirmMaintenance(true)}
        >
          Mettre en maintenance
        </Button>
      )}
    </div>
    <form
      onSubmit={saveMessage}
      noValidate
      className="mt-5 grid gap-3 border-t border-ink-100 pt-5 sm:grid-cols-[1fr_auto] sm:items-end"
    >
      <Textarea
        label="Message affiché aux visiteurs pendant la maintenance"
        name="message"
        rows={2}
        maxLength={400}
        value={message}
        disabled={readOnly}
        error={errors.message}
        onChange={(e) => {
          setMessage(e.target.value);
          clearError("message");
        }}
      />
      {!readOnly && (
        <Button type="submit" variant="outline" disabled={message.trim() === savedMessage.trim()}>
          Enregistrer le message
        </Button>
      )}
    </form>
  </Card>
);
