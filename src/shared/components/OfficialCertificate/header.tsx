/** Certificat officiel : logo, devise, lauriers, titre et ruban « décerné avec fierté à ». */
import { GoldDefs, Laurel } from "./ornaments";
import { ENGRAVED, NAVY, SANS, SERIF } from "./theme";

/** Logo configuré par l'administration, sinon emblème + nom SEN AURA TECH. */
export const CertificateLogo = ({ logoUrl }: { logoUrl?: string }) =>
  logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- logo configuré dans l'administration, capturé dans le PDF
    <img
      src={logoUrl}
      alt="SEN AURA TECH"
      crossOrigin="anonymous"
      className="absolute object-contain object-left"
      style={{ left: 194, top: 36, height: 74, width: 420 }}
    />
  ) : (
    <div className="absolute flex items-center" style={{ left: 194, top: 34, height: 78 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- emblème capturé dans le PDF */}
      <img
        src="/brand/logo-mark.png"
        alt=""
        aria-hidden="true"
        style={{ height: 70, width: 90, objectFit: "contain" }}
      />
      <span
        aria-hidden="true"
        style={{ margin: "0 18px 0 16px", width: 2, height: 62, background: "linear-gradient(#d9ab3b, #0b2160)" }}
      />
      <span>
        <span
          style={{
            display: "block",
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: 38,
            lineHeight: 1,
            letterSpacing: 0.5,
            color: NAVY,
          }}
        >
          SEN <span style={{ color: "#e0a91f" }}>AURA</span> TECH
        </span>
        <span
          style={{
            display: "block",
            marginTop: 8,
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: 12.5,
            letterSpacing: 0.6,
            color: NAVY,
          }}
        >
          TECHNOLOGIE • INNOVATION • SOLUTIONS
        </span>
      </span>
    </div>
  );

/** Devise, lauriers, titre et ruban. */
export const CertificateHeading = () => (
  <>
    {/* Devise */}
    <div className="absolute text-center" style={{ left: 770, top: 30, width: 260, transform: "rotate(-5deg)" }}>
      <p
        style={{
          fontFamily: SERIF,
          fontStyle: "italic",
          fontWeight: 800,
          fontSize: 21.5,
          lineHeight: 1.15,
          color: NAVY,
        }}
      >
        Apprendre aujourd'hui,
        <br />
        Innover demain !
      </p>
      <svg viewBox="0 0 220 14" width="220" height="14" className="mx-auto mt-1" aria-hidden="true">
        <GoldDefs />
        <path d="M4 10 C70 2 150 2 216 6" fill="none" stroke="url(#cert-gold)" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>

    {/* Lauriers */}
    <div className="absolute" style={{ left: 84, top: 86, width: 140, height: 170 }}>
      <Laurel className="h-full w-full" />
    </div>
    <div className="absolute" style={{ left: 899, top: 86, width: 140, height: 170 }}>
      <Laurel flip className="h-full w-full" />
    </div>

    {/* Titre */}
    <div className="absolute" style={{ left: 190, top: 124, width: 743, height: 82 }}>
      <svg viewBox="0 0 743 82" width="743" height="82" className="absolute inset-0" aria-hidden="true">
        <GoldDefs />
        <path
          d="M44 3 H699 C712 3 718 10 724 18 C730 26 740 30 740 41 C740 52 730 56 724 64 C718 72 712 79 699 79 H44 C31 79 25 72 19 64 C13 56 3 52 3 41 C3 30 13 26 19 18 C25 10 31 3 44 3 Z"
          fill="url(#cert-navy)"
          stroke="url(#cert-gold)"
          strokeWidth="4"
        />
        <path
          d="M50 11 H693 C706 11 712 22 720 30 C726 36 730 38 730 41 C730 44 726 46 720 52 C712 60 706 71 693 71 H50 C37 71 31 60 23 52 C17 46 13 44 13 41 C13 38 17 36 23 30 C31 22 37 11 50 11 Z"
          fill="none"
          stroke="#e6c25d"
          strokeWidth="1.1"
          opacity="0.75"
        />
        <circle cx="12" cy="41" r="3.2" fill="#e6c25d" />
        <circle cx="731" cy="41" r="3.2" fill="#e6c25d" />
      </svg>
      <p
        className="absolute inset-0 flex items-center justify-center"
        style={{ fontFamily: ENGRAVED, fontWeight: 800, fontSize: 48, letterSpacing: 1, color: "#ffffff" }}
      >
        CERTIFICAT DE RÉUSSITE
      </p>
    </div>

    {/* Ruban « décerné avec fierté à » */}
    <div className="absolute" style={{ left: 316, top: 196, width: 491, height: 58 }}>
      <svg viewBox="0 0 491 58" width="491" height="58" className="absolute inset-0" aria-hidden="true">
        <GoldDefs />
        <path d="M0 14 H52 V58 H0 L16 36 Z" fill="#b9871a" />
        <path d="M491 14 H439 V58 H491 L475 36 Z" fill="#b9871a" />
        <path d="M30 4 H461 V48 H30 Z" fill="url(#cert-gold-h)" />
        <path d="M30 48 L52 58 V48 Z M461 48 L439 58 V48 Z" fill="#8c6511" />
      </svg>
      <p
        className="absolute flex items-center justify-center"
        style={{
          left: 30,
          right: 30,
          top: 4,
          height: 44,
          fontFamily: ENGRAVED,
          fontWeight: 800,
          fontSize: 23,
          color: NAVY,
        }}
      >
        DÉCERNÉ AVEC FIERTÉ À
      </p>
    </div>
  </>
);
