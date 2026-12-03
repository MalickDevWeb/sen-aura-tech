/**
 * Affiche un contenu de largeur fixe (document A4, reçu, certificat…) réduit à la largeur disponible,
 * sans défilement horizontal : sur mobile on voit le document entier, comme sur papier (et comme le PDF).
 *   <FitToWidth width={794}><article>…</article></FitToWidth>
 */
import React, { useLayoutEffect, useRef, useState } from "react";

export const FitToWidth: React.FC<{ width: number; className?: string; children: React.ReactNode }> = ({
  width,
  className = "",
  children,
}) => {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const update = () => {
      const s = Math.min(1, o.clientWidth / width);
      setScale(s);
      setHeight(i.offsetHeight * s);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={outer} data-fit-outer className={`w-full overflow-hidden ${className}`} style={{ height }}>
      <div
        ref={inner}
        data-fit-inner
        style={{
          width,
          transform: scale < 1 ? `scale(${scale})` : undefined,
          transformOrigin: "top left",
          marginInline: scale < 1 ? undefined : "auto",
        }}
      >
        {children}
      </div>
    </div>
  );
};
