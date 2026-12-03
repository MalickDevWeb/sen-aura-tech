import React, { useRef, useState } from "react";
import { Download, FileText, Image as ImageIcon, MessageSquareText, Presentation, Sparkles } from "lucide-react";
import { Badge, Button, Card, type NoticeTone } from "@/shared/ui";
import {
  generateDigitalERPAffichePDF,
  generateOfficialPresentationPDF,
  generateSolarSecurityBrochurePDF,
} from "@/services/documents/pdfGenerator";
import { downloadSocialVisual } from "../../kit/socialVisual";
import { AmbassadorQr } from "../../../../components/AmbassadorQr";
import { downloadText, pitchTemplates } from "./kit-helpers";
import { LogosCard } from "./LogosCard";

interface AmbassadorKitTabProps {
  ambassadorName: string;
  ambassadorCode: string;
  referralLink: string;
  notify: (tone: NoticeTone, text: React.ReactNode) => void;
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

      <LogosCard />
    </div>
  );
};
