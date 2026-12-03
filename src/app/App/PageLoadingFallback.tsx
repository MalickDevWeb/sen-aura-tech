// Ultra-fast smooth loading fallback with zero layout shift
export const PageLoadingFallback = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-4">
    <div className="w-8 h-8 border-2 border-navy-100 border-t-gold-500 rounded-full animate-spin" />
    <p className="text-xs text-ink-500 font-medium">Chargement…</p>
  </div>
);
