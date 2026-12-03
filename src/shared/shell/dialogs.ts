/**
 * Fenêtres de confirmation, d'information et de saisie, ouvertes PAR N'IMPORTE QUEL MODULE :
 *   if (await confirmAction({ title: "Supprimer ?", message: "…" })) { … }
 *   const motif = await askText({ title: "Motif du refus", message: "…" });
 * Un seul hôte (`<DialogHost />`, monté par la coque) les affiche : les espaces connectés n'ont plus besoin
 * qu'on leur transmette `setConfirmConfig` / `askPrompt` en propriétés.
 */
import { useSyncExternalStore } from "react";

export interface ConfirmOptions {
  title?: string;
  message: string;
  type?: "danger" | "info" | "success" | "warning";
  confirmText?: string;
  cancelText?: string;
}

export interface TextOptions {
  title: string;
  message: string;
  placeholder?: string;
  defaultValue?: string;
}

export type OpenDialog =
  | { kind: "confirm"; options: ConfirmOptions & { isAlert?: boolean }; resolve: (ok: boolean) => void }
  | { kind: "text"; options: TextOptions; resolve: (value: string | undefined) => void };

let current: OpenDialog | null = null;
const listeners = new Set<() => void>();

function show(dialog: OpenDialog | null): void {
  // Une nouvelle fenêtre remplace la précédente, qui est considérée comme annulée
  if (current && dialog) {
    if (current.kind === "confirm") current.resolve(false);
    else current.resolve(undefined);
  }
  current = dialog;
  listeners.forEach((l) => l());
}

/** Demande de confirmation : `true` si l'utilisateur confirme. */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => show({ kind: "confirm", options, resolve }));
}

/** Simple information (un seul bouton). */
export function alertInfo(options: Omit<ConfirmOptions, "cancelText">): Promise<void> {
  return new Promise((resolve) =>
    show({ kind: "confirm", options: { type: "info", ...options, isAlert: true }, resolve: () => resolve() }),
  );
}

/** Saisie d'un texte : la valeur, ou `undefined` si l'utilisateur annule. */
export function askText(options: TextOptions): Promise<string | undefined> {
  return new Promise((resolve) => show({ kind: "text", options, resolve }));
}

/** Pour l'hôte : la fenêtre ouverte et sa fermeture (avec la réponse). */
export function useOpenDialog(): OpenDialog | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => null,
  );
}

export function closeDialog(answer: boolean | string | undefined): void {
  const dialog = current;
  if (!dialog) return;
  current = null;
  if (dialog.kind === "confirm") dialog.resolve(answer === true);
  else dialog.resolve(typeof answer === "string" ? answer : undefined);
  listeners.forEach((l) => l());
}
