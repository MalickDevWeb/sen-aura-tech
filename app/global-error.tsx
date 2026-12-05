"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect, useState } from "react";
import { SentryReportButton } from "@/shared/components/SentryReportButton";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [eventId, setEventId] = useState<string | undefined>();

  useEffect(() => {
    setEventId(Sentry.captureException(error));
  }, [error]);

  return (
    <html lang="fr">
      <body>
        <main
          style={{
            minHeight: "60vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            padding: "1.5rem",
            textAlign: "center",
          }}
        >
          <h1>Une erreur est survenue</h1>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
            <button
              type="button"
              onClick={reset}
              style={{ padding: "0.5rem 1rem", borderRadius: "0.75rem", cursor: "pointer" }}
            >
              Réessayer
            </button>
            <SentryReportButton eventId={eventId} />
          </div>
        </main>
      </body>
    </html>
  );
}
