/** Certificat officiel : sceau central et « Félicitations ! ». */
import { GoldDefs, Seal } from "./ornaments";
import { NAVY, SCRIPT } from "./theme";

export const CertificateClosing = () => (
  <>
    {/* Sceau */}
    <div className="absolute" style={{ left: 488, top: 598 }}>
      <Seal />
      {/* eslint-disable-next-line @next/next/no-img-element -- emblème capturé dans le PDF */}
      <img
        src="/brand/logo-mark.png"
        alt=""
        aria-hidden="true"
        className="absolute object-contain"
        style={{ left: 50, top: 40, width: 46, height: 38 }}
      />
    </div>

    {/* Félicitations */}
    <div className="absolute text-center" style={{ left: 656, top: 634, width: 300, transform: "rotate(-7deg)" }}>
      <p
        style={{
          fontFamily: SCRIPT,
          fontSize: 58,
          lineHeight: 1,
          color: NAVY,
          whiteSpace: "nowrap",
          WebkitTextStroke: `1.4px ${NAVY}`,
        }}
      >
        Félicitations&nbsp;!
      </p>
      <svg viewBox="0 0 240 16" width="240" height="16" className="mx-auto" aria-hidden="true">
        <GoldDefs />
        <path
          d="M6 12 C80 2 170 2 234 8"
          fill="none"
          stroke="url(#cert-gold)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  </>
);
