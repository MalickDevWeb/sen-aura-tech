import React from "react";
import { Bot, RotateCcw } from "lucide-react";
import { Button, Drawer } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { SUGGESTIONS } from "./constants";
import { AIComposer } from "./AIComposer";
import { AIMessageList } from "./AIMessageList";
import { useAIAssistant } from "./useAIAssistant";
import type { AIAssistantDrawerProps } from "./types";

/** Assistant SEN AURA AI : conversation (aiApi.chat → POST /api/ai/chat), analyse de document texte, écoute des réponses. */
export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({ isOpen, onClose, onOpenQuoteWithPrompt }) => {
  const ai = useAIAssistant(onClose);
  const { messages, loading, error, failed, endRef, handleClose, ask, send } = ai;

  return (
    <Drawer
      open={isOpen}
      onClose={handleClose}
      title={
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-gold-500">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            SEN AURA AI
            <span className="text-[12.5px] font-medium text-ink-600">Conseiller pour vos projets tech</span>
          </span>
        </span>
      }
      footer={<AIComposer ai={ai} />}
    >
      <div className="space-y-5">
        <AIMessageList ai={ai} onOpenQuoteWithPrompt={onOpenQuoteWithPrompt} />

        {error && (
          <FormNotice tone="error">
            <span className="flex flex-wrap items-center justify-between gap-2">
              {error}
              {failed && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={() => void ask(failed.prompt)}
                >
                  Réessayer
                </Button>
              )}
            </span>
          </FormNotice>
        )}

        {messages.length === 1 && !loading && (
          <div>
            <p className="mb-2 text-[12px] font-bold uppercase tracking-eyebrow text-ink-500">Suggestions</p>
            <div className="flex flex-col items-start gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-2xl border border-ink-200 bg-white px-3.5 py-2 text-left text-[13px] font-medium text-navy-900 transition-colors hover:border-navy-900 hover:bg-ink-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>
    </Drawer>
  );
};
