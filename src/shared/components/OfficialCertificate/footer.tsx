/** Certificat officiel : bas de page (bandeau d'informations, QR de vérification, signature). */
import { QRCodeCanvas } from "qrcode.react";
import type { Clock3 } from "lucide-react";
import { NAVY, NAVY_DEEP, SANS, SERIF, certificateVerifyUrl } from "./theme";

export interface CertificateInfo {
  icon: typeof Clock3;
  label: string;
  value: string;
}

/** Bandeau d'informations : date d'obtention, durée, mention. */
export function InfoBand({ info }: { info: CertificateInfo[] }) {
  return (
    <div
      className="absolute flex items-stretch"
      style={{
        left: 140,
        width: 843,
        top: 542,
        height: 62,
        borderRadius: 31,
        background: "#fffdf7",
        border: "2px solid #d9ab3b",
        boxShadow: "0 4px 14px rgba(11,33,96,0.08)",
      }}
    >
      {info.map((it, i) => {
        const I = it.icon;
        return (
          <div
            key={it.label}
            className="flex items-center justify-center gap-3"
            style={{
              flex: i === info.length - 1 && info.length > 2 ? 1.45 : 1,
              borderLeft: i ? "2px solid #e3c06a" : undefined,
              margin: "10px 0",
              padding: "0 10px",
            }}
          >
            <I className="h-[34px] w-[34px] shrink-0" strokeWidth={2.1} color={NAVY_DEEP} />
            <div style={{ lineHeight: 1.2 }}>
              <p style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 16.5, color: NAVY_DEEP }}>{it.label}</p>
              <p
                style={{
                  fontFamily: SANS,
                  fontWeight: 700,
                  fontSize: info.length > 2 && i === info.length - 1 ? 15 : 17.5,
                  color: NAVY_DEEP,
                  whiteSpace: "nowrap",
                }}
              >
                {it.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** QR de vérification et identité (sur la vague marine). */
export function QrIdentity({ number }: { number: string }) {
  return (
    <div className="absolute" style={{ left: 40, top: 622, width: 200 }}>
      <div style={{ width: 82, height: 82, padding: 6, background: "#ffffff", borderRadius: 6 }}>
        <QRCodeCanvas
          value={certificateVerifyUrl(number)}
          size={140}
          level="M"
          marginSize={0}
          style={{ width: 70, height: 70 }}
        />
      </div>
      <p style={{ marginTop: 6, fontWeight: 800, fontSize: 13.5, color: "#ffffff" }}>SEN AURA TECH</p>
      <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 12.5, color: "#ffffff" }}>
        Ensemble vers l'innovation
      </p>
      <p style={{ marginTop: 2, fontSize: 10, color: "#c9d6f5", letterSpacing: 0.3 }}>N° {number}</p>
    </div>
  );
}

/** Signature du formateur ou du signataire réglé par l'admin. */
export function Signature({ name, title }: { name: string; title: string }) {
  return (
    <div className="absolute text-center" style={{ left: 232, top: 612, width: 210 }}>
      <svg viewBox="0 0 200 70" width="200" height="70" className="mx-auto" aria-hidden="true">
        <path
          d="M38 52 C52 30 62 10 70 8 C78 6 66 40 60 56 C74 30 92 14 98 20 C102 26 88 42 92 44 C100 46 112 24 118 26 C122 28 112 42 118 42 C126 42 132 30 138 30 C142 32 136 40 142 40 M24 60 C80 54 150 50 186 44"
          fill="none"
          stroke={NAVY}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div style={{ margin: "0 auto", height: 1.6, width: 206, background: NAVY }} />
      <p style={{ marginTop: 6, fontFamily: SANS, fontWeight: 800, fontSize: 19, color: NAVY, whiteSpace: "nowrap" }}>
        {name}
      </p>
      <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 15, color: NAVY, whiteSpace: "nowrap" }}>
        {title.length > 34 ? `${title.slice(0, 33)}…` : title}
      </p>
    </div>
  );
}
