/**
 * Assistant SEN AURA AI (contrat : contract/domains/quotes.ts). En mode démo, réponses simulées marquées `demo: true`.
 * Réponses passées par ../mappers/platform.ts.
 */
import { request } from "../transport";
import { mapped } from "../mappers/core";
import { toAiChatResponse } from "../mappers/platform";

export const aiApi = {
  chat(message: string) {
    return mapped(request("POST", "/api/ai/chat", { body: { message } }), toAiChatResponse);
  },
};
