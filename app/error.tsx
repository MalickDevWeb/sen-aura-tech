"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect, useState } from "react";
import { SentryReportButton } from "@/shared/components/SentryReportButton";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [eventId, setEventId] = useState<string | undefined>();

  useEffect(() => {
    setEventId(Sentry.captureException(error));
  }, [error]);

  return (
    <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-bold">Une erreur est survenue</h1>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-400"
        >
          Réessayer
        </button>
        <SentryReportButton eventId={eventId} />
      </div>
    </main>
  );
}
