import { useEffect, useRef, useState } from "react";
import { aiApi } from "@/services/api/endpoints/ai";
import { aiChatSchema } from "@/services/api/contract/domains/quotes";
import { validate } from "@/shared/validation";
import { useStableHandler } from "@/shared/hooks/useStableHandler";
import { DOC_MAX_BYTES, DOC_MAX_CHARS, WELCOME } from "./constants";
import { canSpeak } from "./helpers";
import type { Attachment, Message } from "./types";

/** État et actions de l'assistant : conversation, pièce jointe, lecture vocale. */
export function useAIAssistant(onClose: () => void) {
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

  return {
    messages,
    input,
    setInput,
    attachment,
    setAttachment,
    loading,
    error,
    failed,
    speakingIdx,
    endRef,
    fileRef,
    handleClose,
    ask,
    send,
    onPickFile,
    toggleSpeak,
    lastUserQuestion,
    lastAiIdx,
  };
}

export type AIAssistantState = ReturnType<typeof useAIAssistant>;
