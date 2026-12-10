export interface BatchResult {
  succeeded: number;
  failed: number;
  firstError?: string;
}

/**
 * Exécute une action unitaire sur un lot d'éléments en séquence (protège la limite de débit API et interrompt sur
 * 401/403 pour ne pas multiplier les essais de PIN invalides).
 */
export async function runBatchAction<T>(
  items: T[],
  executor: (item: T) => Promise<{ ok: boolean; status?: number; error?: string | null }>,
): Promise<BatchResult> {
  let succeeded = 0;
  let failed = 0;
  let firstError: string | undefined;

  for (const item of items) {
    const res = await executor(item);
    if (res.ok) {
      succeeded += 1;
      continue;
    }
    failed += 1;
    if (!firstError) firstError = res.error || "Opération impossible.";
    if (res.status === 401 || res.status === 403) {
      break;
    }
  }

  return { succeeded, failed, firstError };
}
