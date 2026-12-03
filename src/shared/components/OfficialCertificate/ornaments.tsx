/** Certificat officiel : ornements (titre, dorures, fond, lauriers, sceau, rosette). */
import React from "react";

/** Formation : les mots après « avec » (ou « : ») ressortent en or, comme sur le modèle. */
export function CourseTitle({ title }: { title: string }) {
  const m = title.match(/^(.*?\s(?:avec|:)\s)(.+)$/i);
  if (!m) return <>{title}</>;
  return (
    <>
      {m[1]}
      {m[2].split(/(\s*(?:&|et|,)\s*)/).map((part, i) =>
        /^\s*(?:&|et|,)\s*$/.test(part) ? (
          <React.Fragment key={i}>{part}</React.Fragment>
        ) : (
          <span key={i} style={{ color: "#f5c542" }}>
            {part}
          </span>
        ),
      )}
    </>
  );
}

/* ---------------- Décors SVG ---------------- */
export { GoldDefs, Backdrop } from "./backdrop";
export { Laurel, Seal, Rosette } from "./emblems";
