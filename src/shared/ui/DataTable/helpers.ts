import React from "react";
import type { DataTableAction, DataTableEmpty } from "./types";

export const ALIGN = { left: "text-left", right: "text-right", center: "text-center" } as const;

export const isEmptyConfig = (e: unknown): e is DataTableEmpty =>
  !!e && typeof e === "object" && !React.isValidElement(e) && !Array.isArray(e) && "title" in (e as object);

export const actionLabel = <T>(a: DataTableAction<T>, row: T) =>
  typeof a.label === "function" ? a.label(row) : a.label;

export const ACTION_TONE = {
  default: "text-navy-900 hover:bg-ink-100",
  primary: "border border-gold-500 bg-gold-50 text-gold-700 hover:bg-gold-100",
  danger: "text-danger-500 hover:bg-ink-100",
} as const;

/** Colonne d'actions toujours visible à droite quand le tableau défile horizontalement (écrans moyens). */
export const STICKY_ACTIONS = "sticky right-0 z-[1] shadow-[-10px_0_12px_-12px_rgba(8,40,80,0.35)]";

export const pagerBtn =
  "flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 bg-white text-navy-900 transition-colors hover:bg-ink-100 disabled:pointer-events-none disabled:opacity-40";
