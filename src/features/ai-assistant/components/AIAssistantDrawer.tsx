import React, { useEffect, useRef, useState } from "react";
import { Bot, FileText, Paperclip, RotateCcw, Send, Square, Volume2, X } from "lucide-react";
import { aiApi } from "@/services/api/endpoints/ai";
import { aiChatSchema } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import { Button, Drawer } from "@/shared/ui";
import { FormNotice } from "@/shared/components/forms/FormBlocks";
import { useStableHandler } from "@/shared/hooks/useStableHandler";

interface AIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenQuoteWithPrompt: (promptText: string) => void;
}

interface Message {
  sender: "user" | "ai";
  text: string;
  /** Nom du document joint (messages utilisateur) */
  attachment?: string;
}

interface Attachment {
  name: string;
  content: string;
}

const WELCOME: Message = {
  sender: "ai",
  text: "Bonjour ! Je suis **SEN AURA AI**, votre conseiller technique. Je peux vous aider à cadrer un projet (application, installation solaire, vidéosurveillance), trouver un professionnel ou choisir une formation.",
};

const SUGGESTIONS = [
  "Combien coûte une application mobile e-commerce avec paiement Wave ?",
  "Je cherche un installateur de caméras et de panneaux solaires à Thiès.",
  "Quelles formations en IA et Cloud me conseillez-vous ?",
];

/** Documents texte analysables directement (le serveur ne lit pas encore les PDF). */
const DOC_ACCEPT = ".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json";
const DOC_MAX_BYTES = 200 * 1024;
const DOC_MAX_CHARS = 20000;

/** Mise en forme minimale des réponses : **gras** et puces. */
function renderRich(text: string) {
  return text
    .replace(/^\s*[*-]\s+/gm, "• ")
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      ),
    );
}

const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Assistant SEN AURA AI : conversation (aiApi.chat → POST /api/ai/chat), analyse de document texte, écoute des réponses. */
export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({ isOpen, onClose, onOpenQuoteWithPrompt }) => {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ prompt: string } | null>(null);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleClose = useStableHandler(() => {
    if (canSpeak()) window.speechSynthesis.cancel();
    setSpeakingIdx(null);
    onClose();
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, loading, error]);

  useEffect(
    () => () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    },
    [],
  );

  const ask = async (prompt: string) => {
    setLoading(true);
    setError(null);
    setFailed(null);
    try {
      const res = await aiApi.chat(prompt);
      const answer = res.data?.response;
      if (!res.ok || typeof answer !== "string" || !answer.trim()) {
        setError(
          res.status === 0 || !res.error
            ? "SEN AURA AI n'a pas pu répondre. Vérifiez votre connexion puis réessayez."
            : res.error,
        );
        setFailed({ prompt });
        return;
      }
      setMessages((prev) => [...prev, { sender: "ai", text: answer }]);
    } finally {
      setLoading(false);
    }
  };

  const send = (text: string) => {
    const question = text.trim();
    if ((!question && !attachment) || loading) return;
    const shown = question || `Analyse du document « ${attachment?.name} »`;
    const prompt = attachment
      ? `${question || "Analyse ce document : résume-le et donne les points clés, risques et recommandations."}\n\n--- Document : ${attachment.name} ---\n${attachment.content}`
      : question;
    // Même règle que le serveur (aiChatSchema) : longueur, pas de HTML / script.
    const check = validate(aiChatSchema, { message: prompt });
    if (!check.ok) {
      setError(Object.values(check.errors)[0] || "Message invalide.");
      return;
    }
    setMessages((prev) => [...prev, { sender: "user", text: shown, attachment: attachment?.name }]);
    setInput("");
    setAttachment(null);
    void ask(prompt);
  };

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > DOC_MAX_BYTES) {
      setError(`Document trop volumineux (${Math.round(DOC_MAX_BYTES / 1024)} Ko maximum).`);
      return;
    }
    try {
      const content = (await file.text()).slice(0, DOC_MAX_CHARS);
      setAttachment({ name: file.name, content });
    } catch {
      setError("Lecture du document impossible.");
    }
  };

  const toggleSpeak = (idx: number, text: string) => {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speakingIdx === idx) {
      setSpeakingIdx(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ""));
    utterance.lang = "fr-FR";
    utterance.onend = () => setSpeakingIdx((cur) => (cur === idx ? null : cur));
    setSpeakingIdx(idx);
    synth.speak(utterance);
  };

  const lastUserQuestion = [...messages].reverse().find((m) => m.sender === "user")?.text ?? "";
  const lastAiIdx = messages.length - 1;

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
      footer={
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
      }
    >
      <div className="space-y-5">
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
                            speakingIdx === idx ? (
                              <Square className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )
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
