import * as Sentry from "@sentry/nextjs";
import React from "react";
import { SentryReportButton } from "./SentryReportButton";
import { isStaleChunkError, reloadOnceForNewVersion } from "./staleChunk";

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  eventId?: string;
}

export class AppErrorBoundary extends React.Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Onglet ouvert avant une mise en ligne : la page demandée n'existe plus dans cette version, on recharge.
    if (isStaleChunkError(error) && reloadOnceForNewVersion()) return;
    console.error("Application module error:", error);
    const eventId = Sentry.captureException(error, {
      extra: { componentStack: errorInfo.componentStack },
    });
    this.setState({ eventId });
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-4 rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-navy-900">Cette section a rencontré un problème</h2>
          <p className="text-sm text-ink-600">
            Rechargez cette page pour reprendre votre activité ou signalez l&apos;incident à notre équipe.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-xl bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-400"
            >
              Recharger
            </button>
            <SentryReportButton eventId={this.state.eventId} />
          </div>
        </div>
      </div>
    );
  }
}
