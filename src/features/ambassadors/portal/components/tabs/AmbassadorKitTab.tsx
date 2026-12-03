import React, { useRef, useState } from "react";
import { Download, FileText, Image as ImageIcon, MessageSquareText, Presentation, Sparkles } from "lucide-react";
import { Badge, Button, Card, buttonClass, type NoticeTone } from "@/shared/ui";
import {
  generateDigitalERPAffichePDF,
  generateOfficialPresentationPDF,
  generateSolarSecurityBrochurePDF,
} from "@/services/documents/pdfGenerator";
import { downloadSocialVisual } from "../kit/socialVisual";
import { AmbassadorQr } from "../../../components/AmbassadorQr";

interface AmbassadorKitTabProps {
  ambassadorName: string;
  ambassadorCode: string;
  referralLink: string;
  notify: (tone: NoticeTone, text: React.ReactNode) => void;
}

const LOGOS = [
  { file: "/brand/logo-stacked.png", name: "Logo complet", note: "Fonds clairs", dark: false },
  { file: "/brand/logo-mark.png", name: "Emblème", note: "Fonds clairs", dark: false },
  { file: "/brand/logo-mark-light.png", name: "Emblème clair", note: "Fonds marine ou photo", dark: true },
];

function pitchTemplates(code: string, link: string) {
  return `MODÈLES DE MESSAGES — PROGRAMME AMBASSADEURS SEN AURA TECH
Matricule ambassadeur : ${code}
Lien personnel : ${link}

1. ÉNERGIE SOLAIRE (villas, bureaux, commerces)
Bonjour [Nom], je suis ambassadeur officiel SEN AURA TECH.
Face aux coupures et aux factures d'électricité, SEN AURA TECH installe des systèmes solaires hybrides avec batteries lithium et bascule automatique.
Souhaitez-vous qu'un technicien étudie gratuitement votre besoin ? Voici le lien pour en savoir plus : ${link}

2. VIDÉOSURVEILLANCE (commerces, chantiers, résidences)
Bonjour [Nom], saviez-vous que vous pouvez surveiller vos locaux 24 h/24 depuis votre téléphone ?
SEN AURA TECH installe des caméras 4K avec détection intelligente et alertes.
Je peux vous mettre en relation avec leur équipe : ${link}

3. ERP & GESTION COMMERCIALE (boutiques, grossistes)
Bonjour [Nom], pour suivre vos ventes, vos stocks et votre caisse (avec Wave et Orange Money), SEN AURA TECH propose un logiciel simple, sur mobile et ordinateur.
Une démonstration de 10 minutes vous intéresse ? ${link}

4. APPLICATION WEB / MOBILE SUR MESURE
Bonjour [Nom], SEN AURA TECH conçoit des sites et applications adaptés à votre activité, avec paiement mobile intégré.
Décrivez-moi votre projet, je transmets à leur équipe : ${link}
`;
}

function downloadText(content: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Kit marketing : documents officiels, logos, messages types et visuel personnalisé. */
export const AmbassadorKitTab: React.FC<AmbassadorKitTabProps> = ({
  ambassadorName,
  ambassadorCode,
  referralLink,
  notify,
}) => {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (id: string, title: string, action: () => boolean | void | Promise<unknown>) => {
    setBusy(id);
    try {
      const result = await action();
      if (result === false) throw new Error("échec");
      notify("success", `« ${title} » téléchargé.`);
    } catch (e) {
      console.error(e);
      notify("error", `Le téléchargement de « ${title} » a échoué. Réessayez.`);
    } finally {
      setBusy(null);
    }
  };

  const DOCS = [
    {
      id: "presentation",
      title: "Présentation officielle",
      type: "PDF",
      desc: "Présentation de l'entreprise et de ses pôles de compétences, pour vos rendez-vous.",
      Icon: Presentation,
      action: () => generateOfficialPresentationPDF("presentation-officielle-sen-aura-tech.pdf"),
    },
    {
      id: "affiche",
      title: "Affiche solutions digitales & ERP",
      type: "PDF",
      desc: "Visuel grand format à imprimer ou à publier sur vos réseaux.",
      Icon: ImageIcon,
      action: () => generateDigitalERPAffichePDF("affiche-solutions-digitales-erp-sen-aura-tech.pdf"),
    },
    {
      id: "brochure",
      title: "Brochure caméras & solaire",
      type: "PDF",
      desc: "Fiche technique pour vos prospects : villas, commerces, chantiers.",
      Icon: FileText,
      action: () => generateSolarSecurityBrochurePDF("brochure-cameras-solaire-sen-aura-tech.pdf"),
    },
    {
      id: "messages",
      title: "Messages de prospection",
      type: "Texte",
      desc: "Quatre messages prêts à envoyer sur WhatsApp ou LinkedIn, avec votre lien personnel.",
      Icon: MessageSquareText,
      action: () =>
        downloadText(
          pitchTemplates(ambassadorCode, referralLink),
          `messages-prospection-sen-aura-tech-${ambassadorCode}.txt`,
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <p className="text-[14.5px] text-ink-600">
        Les supports officiels pour présenter SEN AURA TECH. Utilisez toujours ces fichiers, sans modifier le logo ni
        les couleurs.
      </p>

      {/* Visuel personnalisé */}
      <Card padding="lg" className="grid items-center gap-6 md:grid-cols-[minmax(0,260px)_1fr]">
        <div
          className="relative mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl bg-navy-900 p-4 text-on-strong"
          aria-hidden="true"
        >
          <span className="absolute -right-3 -top-6 h-28 w-3 rotate-[35deg] bg-gold-500" />
          <span className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-navy-800" />
          <div className="relative flex items-center gap-1.5">
            <img src="/brand/logo-mark-light.png" alt="" className="h-5 w-auto" />
            <span className="font-brand text-[9px] font-extrabold">
              SEN <span className="text-gold-500">AURA</span> TECH
            </span>
          </div>
          <p className="relative mt-5 font-display text-[16px] font-extrabold leading-tight">
            Un projet digital,
            <br />
            solaire ou sécurité ?
          </p>
          <p className="relative mt-1.5 text-[9px] font-bold text-gold-500">
            Je vous mets en relation avec les experts SEN AURA TECH.
          </p>
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-extrabold">{ambassadorName}</p>
              <p className="truncate text-[8px] text-gold-400">Ambassadeur · {ambassadorCode}</p>
            </div>
            <div className="w-14 shrink-0 rounded-md bg-white p-1">
              <AmbassadorQr ref={qrRef} value={referralLink} size={512} />
            </div>
          </div>
        </div>
        <div>
          <Badge tone="gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Personnalisé
          </Badge>
          <h3 className="mt-3 text-[18px] font-bold text-navy-900">Visuel pour vos réseaux sociaux</h3>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-600">
            Image carrée 1080 × 1080 aux couleurs officielles, avec votre nom, votre matricule et le QR code de votre
            lien personnel. Idéale pour WhatsApp, Facebook, Instagram et LinkedIn.
          </p>
          <Button
            className="mt-4"
            variant="secondary"
            loading={busy === "visual"}
            icon={<Download className="h-4 w-4" />}
            onClick={() =>
              run("visual", "Visuel réseaux sociaux", () =>
                downloadSocialVisual({
                  name: ambassadorName,
                  code: ambassadorCode,
                  referralLink,
                  qrCanvas: qrRef.current,
                }),
              )
            }
          >
            Télécharger le visuel (PNG)
          </Button>
        </div>
      </Card>

      {/* Documents */}
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {DOCS.map(({ id, title, type, desc, Icon, action }) => (
          <Card as="li" key={id} className="flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold-50 text-gold-600">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <Badge tone="info">{type}</Badge>
            </div>
            <h3 className="mt-4 text-[15.5px] font-bold text-navy-900">{title}</h3>
            <p className="mt-1 flex-1 text-[13.5px] leading-relaxed text-ink-600">{desc}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              loading={busy === id}
              icon={<Download className="h-4 w-4" />}
              onClick={() => run(id, title, action)}
            >
              Télécharger
            </Button>
          </Card>
        ))}
      </ul>

      {/* Logos officiels */}
      <Card>
        <h3 className="text-[16px] font-bold text-navy-900">Logos officiels</h3>
        <p className="mt-1 text-[13.5px] text-ink-600">Fichiers PNG haute définition sur fond transparent.</p>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {LOGOS.map((l) => (
            <li key={l.file} className="overflow-hidden rounded-2xl border border-ink-100">
              <div className={`flex h-32 items-center justify-center p-5 ${l.dark ? "bg-navy-900" : "bg-ink-50"}`}>
                <img src={l.file} alt={`${l.name} SEN AURA TECH`} className="max-h-full w-auto object-contain" />
              </div>
              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-navy-900">{l.name}</p>
                  <p className="text-[12px] text-ink-500">{l.note}</p>
                </div>
                <a href={l.file} download className={buttonClass("ghost", "icon")} aria-label={`Télécharger ${l.name}`}>
                  <Download className="h-4 w-4" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};
