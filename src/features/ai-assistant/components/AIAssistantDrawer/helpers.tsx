import React from "react";

/** Mise en forme minimale des réponses : **gras** et puces. */
export function renderRich(text: string) {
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

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
