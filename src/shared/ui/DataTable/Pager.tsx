import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pagerBtn } from "./helpers";

interface PagerProps {
  label: string;
  current: number;
  size: number;
  total: number;
  pageCount: number;
  setPage: (page: number) => void;
}

/** Pagination du tableau. */
export const Pager: React.FC<PagerProps> = ({ label, current, size, total, pageCount, setPage }) => (
  <nav
    className="flex items-center justify-between gap-3 text-[13px] text-ink-600"
    aria-label={`Pagination — ${label}`}
  >
    <span>
      {current * size + 1}–{Math.min(total, (current + 1) * size)} sur {total}
    </span>
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setPage(current - 1)}
        disabled={current === 0}
        aria-label="Page précédente"
        className={pagerBtn}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="px-2 font-semibold text-navy-900">
        {current + 1} / {pageCount}
      </span>
      <button
        type="button"
        onClick={() => setPage(current + 1)}
        disabled={current >= pageCount - 1}
        aria-label="Page suivante"
        className={pagerBtn}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  </nav>
);
