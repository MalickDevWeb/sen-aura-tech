import React from "react";
import { Bot, FileText, Square, Volume2 } from "lucide-react";
import { Button } from "@/shared/ui";
import { canSpeak, renderRich } from "./helpers";
import type { AIAssistantState } from "./useAIAssistant";

/** Fil de la conversation : messages, actions (écoute, devis) et indicateur de rédaction. */
export const AIMessageList: React.FC<{ ai: AIAssistantState; onOpenQuoteWithPrompt: (promptText: string) => void }> = ({
  ai,
  onOpenQuoteWithPrompt,
}) => {
  const { messages, loading, speakingIdx, toggleSpeak, lastAiIdx, handleClose, lastUserQuestion } = ai;
  return (
    <div role="log" aria-live="polite" aria-label="Conversation avec SEN AURA AI" className="space-y-4">
      {messages.map((m, idx) =>
        m.sender === "user" ? (
          <div key={idx} className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-md bg-navy-900 px-4 py-3 text-[14px] leading-relaxed text-on-strong">
              {m.attachment && (
                <span className="mb-1.5 flex items-center gap-1.5 text-[12.5px] text-gold-300">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" /> {m.attachment}
                </span>
              )}
              <span className="whitespace-pre-wrap">{m.text}</span>
            </div>
          </div>
        ) : (
          <div key={idx} className="flex items-start gap-2.5">
            <span
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-500"
              aria-hidden="true"
            >
              <Bot className="h-4 w-4" />
            </span>
            <div className="min-w-0 max-w-[85%]">
              <div className="whitespace-pre-wrap rounded-2xl rounded-tl-md border border-ink-100 bg-ink-50 px-4 py-3 text-[14px] leading-relaxed text-navy-900">
                {renderRich(m.text)}
              </div>
              {idx > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {canSpeak() && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={
                        speakingIdx === idx ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />
                      }
                      onClick={() => toggleSpeak(idx, m.text)}
                    >
                      {speakingIdx === idx ? "Arrêter" : "Écouter"}
                    </Button>
                  )}
                  {idx === lastAiIdx && !loading && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<FileText className="h-3.5 w-3.5" />}
                      onClick={() => {
                        handleClose();
                        onOpenQuoteWithPrompt(lastUserQuestion.slice(0, 80));
                      }}
                    >
                      Demander un devis
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        ),
      )}

      {loading && (
        <div className="flex items-center gap-2.5" role="status">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-500"
            aria-hidden="true"
          >
            <Bot className="h-4 w-4" />
          </span>
          <span
            className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-ink-100 bg-ink-50 px-4 py-3.5"
            aria-label="SEN AURA AI rédige une réponse"
          >
            {[0, 150, 300].map((d) => (
              <span
                key={d}
                className="h-1.5 w-1.5 rounded-full bg-navy-400 motion-safe:animate-bounce"
                style={{ animationDelay: `${d}ms` }}
              />
            ))}
          </span>
        </div>
      )}
    </div>
  );
};
