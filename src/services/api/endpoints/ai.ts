/** Assistant SEN AURA AI (contrat : contract/domains/quotes.ts). En mode démo, réponses simulées marquées `demo: true`. */
import type { AiChatResponseDTO } from "../contract/domains/quotes";
import { request } from "../transport";

export const aiApi = {
  chat(message: string) {
    return request<AiChatResponseDTO>("POST", "/api/ai/chat", { body: { message } });
  },
};
