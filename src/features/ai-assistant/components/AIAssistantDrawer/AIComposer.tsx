import React from "react";
import { FileText, Paperclip, Send, X } from "lucide-react";
import { Button } from "@/shared/ui";
import { DOC_ACCEPT } from "./constants";
import type { AIAssistantState } from "./useAIAssistant";

/** Zone de saisie : pièce jointe, question et envoi. */
export const AIComposer: React.FC<{ ai: AIAssistantState }> = ({ ai }) => {
  const { input, setInput, attachment, setAttachment, loading, fileRef, send, onPickFile } = ai;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send(input);
      }}
      className="space-y-2"
    >
      {attachment && (
        <div className="flex items-center gap-2 rounded-xl border border-ink-100 bg-ink-50 px-3 py-2 text-[13px] text-navy-900">
          <FileText className="h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{attachment.name}</span>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            aria-label={`Retirer ${attachment.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-ink-500 hover:bg-ink-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="flex items-end gap-2">
        <input
          ref={fileRef}
          type="file"
          accept={DOC_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void onPickFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Joindre un document texte à analyser"
          title="Joindre un document (.txt, .md, .csv, .json)"
          onClick={() => fileRef.current?.click()}
          disabled={loading}
        >
          <Paperclip className="h-5 w-5" />
        </Button>
        <label htmlFor="ai-drawer-input" className="sr-only">
          Votre question
        </label>
        <textarea
          id="ai-drawer-input"
          name="message"
          maxLength={2000}
          data-autofocus
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          placeholder={attachment ? "Que voulez-vous savoir sur ce document ?" : "Posez votre question…"}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-ink-200 bg-white px-4 py-2.5 text-[14px] text-navy-900 placeholder:text-ink-400 focus:border-navy-900 focus:outline-none"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Envoyer"
          loading={loading}
          disabled={!input.trim() && !attachment}
        >
          {!loading && <Send className="h-4 w-4" />}
        </Button>
      </div>
    </form>
  );
};
