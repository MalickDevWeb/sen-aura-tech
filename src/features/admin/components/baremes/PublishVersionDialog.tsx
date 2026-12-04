/** Fenêtre « Publier une nouvelle version à partir du … » d'un barème daté (générique). */
import React from "react";
import { RefreshCw, Send } from "lucide-react";
import type { ScaleVersionDTO } from "@/services/api/contract/domains/baremes.schemas";
import { Button, Dialog, Input, Notice } from "@/shared/ui";
import { todayInput, type PublishVersionState } from "./usePublishVersion";
import type { ScaleDefinition } from "./types";

interface Props<V extends ScaleVersionDTO> {
  def: ScaleDefinition<V>;
  state: PublishVersionState<V>;
  scopeLabel?: string;
  scope?: string;
  onReload: () => void;
}

export function PublishVersionDialog<V extends ScaleVersionDTO>({ def, state, scopeLabel, scope, onReload }: Props<V>) {
  const { Fields } = def;
  return (
    <Dialog
      open={state.open}
      onClose={state.close}
      size="lg"
      title={`Nouvelle version : ${def.label}${scopeLabel ? ` · ${scopeLabel}` : ""}`}
      description="La version en vigueur reste appliquée jusqu'à la date choisie ; rien de ce qui existe déjà n'est modifié."
      footer={
        <>
          <Button variant="ghost" onClick={state.close} disabled={state.busy}>
            Annuler
          </Button>
          <Button icon={<Send className="h-4 w-4" />} loading={state.busy} onClick={() => void state.submit(scope)}>
            Publier
          </Button>
        </>
      }
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void state.submit(scope);
        }}
      >
        <Input
          type="date"
          name="validFrom"
          label="Publier une nouvelle version à partir du"
          min={todayInput()}
          value={state.day}
          required
          error={state.errors.validFrom || undefined}
          hint="Aujourd'hui = dès la publication. Jamais rétroactif : les éléments déjà créés gardent leur version."
          onChange={(e) => state.setDay(e.target.value)}
        />
        <Fields values={state.values} set={state.set} errors={state.errors} />
        {state.error && (
          <Notice
            tone="error"
            action={
              state.conflict ? (
                <Button size="sm" variant="outline" icon={<RefreshCw className="h-4 w-4" />} onClick={onReload}>
                  Recharger
                </Button>
              ) : undefined
            }
          >
            {state.error}
          </Notice>
        )}
      </form>
    </Dialog>
  );
}
