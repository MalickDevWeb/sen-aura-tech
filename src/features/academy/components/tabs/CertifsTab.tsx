import React from "react";
import { Award, BadgeCheck, ClipboardCheck, GraduationCap, ShieldCheck } from "lucide-react";
import { Card, RevealItem } from "@/shared/ui";
import { CertificateVerifier } from "../CertificateVerifier";

const STEPS = [
  {
    icon: <GraduationCap className="h-5 w-5" />,
    title: "Suivez une formation",
    text: "Cours, travaux pratiques et accompagnement par nos formateurs.",
  },
  {
    icon: <ClipboardCheck className="h-5 w-5" />,
    title: "Validez l'évaluation",
    text: "Un examen pratique confirme les compétences acquises.",
  },
  {
    icon: <Award className="h-5 w-5" />,
    title: "Recevez votre certificat",
    text: "Chaque certificat porte un numéro unique et vérifiable.",
  },
];

export const CERTIF_INPUT_ID = "academy-verify-certifs";

export const CertifsTab: React.FC = () => (
  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <div>
      <h2 className="font-display text-[24px] font-extrabold text-navy-900 lg:text-[28px]">
        Des certifications reconnues
      </h2>
      <p className="mt-1 max-w-xl text-[15px] text-ink-600">
        Recruteurs et organismes peuvent vérifier l'authenticité d'un certificat SEN AURA Academy en quelques secondes.
      </p>
      <ol className="mt-6 space-y-3">
        {STEPS.map((s, i) => (
          <RevealItem
            key={s.title}
            index={i}
            distance={24}
            className="flex gap-4 rounded-2xl border border-ink-100 bg-white p-4"
          >
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              {s.icon}
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-gold-500 text-[11px] font-bold text-navy-950">
                {i + 1}
              </span>
            </span>
            <div>
              <p className="text-[15px] font-bold text-navy-900">{s.title}</p>
              <p className="text-[13.5px] text-ink-600">{s.text}</p>
            </div>
          </RevealItem>
        ))}
      </ol>
    </div>

    <Card padding="lg" className="self-start">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-gold-500">
        <ShieldCheck className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-[19px] font-extrabold text-navy-900">Vérifier un certificat</h3>
      <p className="mt-1 text-[14px] text-ink-600">
        Entrez le numéro inscrit sur le certificat, au format SAT-CERT-2026-0042.
      </p>
      <div className="mt-5">
        <CertificateVerifier inputId={CERTIF_INPUT_ID} showExample verifyFromUrl />
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[12.5px] text-ink-500">
        <BadgeCheck className="h-4 w-4 text-gold-600" /> Vérification gratuite, sans inscription.
      </p>
    </Card>
  </div>
);
