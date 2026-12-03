/** Question de quiz en cours de saisie (brouillon local, avant validation et envoi). */
import { localKey } from "../../utils";

export type DraftQuestion = { key: string; text: string; options: string[]; correctIndex: number };
export const newQuestion = (): DraftQuestion => ({ key: localKey("q"), text: "", options: ["", ""], correctIndex: 0 });
