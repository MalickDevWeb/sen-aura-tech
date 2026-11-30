"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>Une erreur est survenue</h1>
      <button type="button" onClick={reset}>
        Réessayer
      </button>
    </main>
  );
}
