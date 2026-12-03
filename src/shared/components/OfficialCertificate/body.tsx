/** Certificat officiel : nom du lauréat et intitulé de la formation. */
import { CourseTitle, GoldDefs } from "./ornaments";
import { NAVY, NAVY_DEEP, SANS, SCRIPT, SERIF, type OfficialCertificateData } from "./theme";

export const CertificateBody = ({ data }: { data: OfficialCertificateData }) => (
  <>
    {/* Nom */}
    <p
      className="absolute text-center"
      style={{
        left: 120,
        right: 120,
        top: 248,
        fontFamily: SCRIPT,
        fontSize: data.studentName.length > 26 ? 72 : 92,
        lineHeight: 1.15,
        color: NAVY,
        whiteSpace: "nowrap",
        WebkitTextStroke: `1.6px ${NAVY}`,
      }}
    >
      {data.studentName}
    </p>

    {/* Filet + étoile */}
    <svg
      viewBox="0 0 640 24"
      width="640"
      height="24"
      className="absolute"
      style={{ left: 241, top: 350 }}
      aria-hidden="true"
    >
      <GoldDefs />
      <path d="M0 13 H292" stroke="#d2a232" strokeWidth="3" />
      <path d="M348 13 H640" stroke="#d2a232" strokeWidth="3" />
      <path
        d="M320 1 L324.5 9.5 L334 10.5 L327 17 L329 26 L320 21 L311 26 L313 17 L306 10.5 L315.5 9.5 Z"
        fill="url(#cert-gold)"
      />
    </svg>

    <p
      className="absolute text-center"
      style={{ left: 0, right: 0, top: 371, fontFamily: SERIF, fontWeight: 500, fontSize: 26, color: NAVY_DEEP }}
    >
      Pour avoir suivi et validé avec succès la formation
    </p>

    {/* Formation */}
    <div
      className="absolute flex items-center justify-center"
      style={{
        left: 120,
        width: 883,
        top: 414,
        height: 56,
        borderRadius: 28,
        background: `linear-gradient(90deg, ${NAVY_DEEP}, ${NAVY} 50%, ${NAVY_DEEP})`,
        border: "3px solid #d9ab3b",
        boxShadow: "0 0 0 1.5px #f3d98a inset",
      }}
    >
      <p
        className="px-8 text-center"
        style={{
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: data.courseTitle.length > 52 ? 23 : data.courseTitle.length > 40 ? 28 : 33,
          color: "#ffffff",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        <CourseTitle title={data.courseTitle} />
      </p>
    </div>

    <p
      className="absolute text-center"
      style={{
        left: 160,
        right: 160,
        top: 480,
        fontFamily: SERIF,
        fontStyle: "italic",
        fontWeight: 600,
        fontSize: 21,
        lineHeight: 1.3,
        color: NAVY,
      }}
    >
      Votre engagement, votre détermination et votre soif d'apprendre
      <br />
      sont la preuve de votre excellence.
    </p>
  </>
);
