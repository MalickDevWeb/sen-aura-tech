/**
 * Mode démo : rappel de l'« opérateur simulé ». En production, Wave / Orange Money signent leurs rappels avec un
 * secret connu du seul serveur (WAVE_WEBHOOK_SECRET…) et le navigateur n'intervient jamais. En démonstration, la page
 * /paiement/simulation joue le rôle de l'opérateur : elle signe le rappel avec ce secret DE DÉMO (public, sans valeur),
 * et le faux serveur vérifie la signature exactement comme le fera le backend (rappel non signé → 401).
 */

const DEMO_SECRET = "sen-aura-demo-operateur";

/** Corps normalisé du rappel simulé (le backend normalise de même les formats Wave et Orange Money). */
export interface DemoCallbackBody {
  /** Référence PAY-… ou identifiant du paiement */
  paymentReference: string;
  /** Référence de la transaction chez l'opérateur (unique) */
  operatorReference: string;
  amountFCFA: number;
  currency: "XOF";
  status: "SUCCES" | "ECHEC";
}

function stable(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "";
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  return `{${Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`)
    .join(",")}}`;
}

/** Signature de démonstration : empreinte FNV-1a du corps et de l'opérateur (non cryptographique, démo seulement). */
export function demoCallbackSignature(operator: string, body: unknown): string {
  let h = 0x811c9dc5;
  const input = `${DEMO_SECRET}|${operator}|${stable(body)}`;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `demo-v1=${h.toString(16).padStart(8, "0")}`;
}

/** Référence de transaction simulée (« WAVE-DEMO-… », « OM-DEMO-… »). */
export function demoOperatorReference(operator: string): string {
  const prefix = operator.startsWith("orange") ? "OM" : "WAVE";
  return `${prefix}-DEMO-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}
