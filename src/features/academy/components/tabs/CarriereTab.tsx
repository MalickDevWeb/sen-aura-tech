import React, { useState } from "react";
import { ArrowRight, Briefcase, Download, FileUser, Handshake, MessagesSquare, Target } from "lucide-react";
import { Badge, Button, Card, CardHeader, Input, Textarea } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";

const SERVICES = [
  {
    icon: <Target className="h-5 w-5" />,
    title: "Bilan de compétences",
    text: "Identifiez vos points forts et la formation adaptée.",
  },
  {
    icon: <MessagesSquare className="h-5 w-5" />,
    title: "Préparation aux entretiens",
    text: "Simulations techniques et RH avec nos formateurs.",
  },
  {
    icon: <Handshake className="h-5 w-5" />,
    title: "Réseau de recruteurs",
    text: "Mise en relation avec les entreprises partenaires.",
  },
];

export const CarriereTab: React.FC = () => {
  const { openQuote, navigate } = useSiteNav();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [summary, setSummary] = useState("");
  const [skills, setSkills] = useState("");
  const skillList = skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const exportPdf = async () => {
    const { generateGenericPDF } = await import("@/services/documents/pdfGenerator");
    const safe = (name || "CV").replace(/[^a-zA-Z0-9]+/g, "_");
    generateGenericPDF(`CV_${safe}.pdf`, `Curriculum Vitae — ${name || "Votre nom"}`, "SEN AURA ACADEMY", [
      { title: "Titre professionnel", content: role || "—" },
      ...(summary.trim() ? [{ title: "Profil", content: summary.trim() }] : []),
      { title: "Compétences", content: skillList.length ? skillList.join(", ") : "—" },
    ]);
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-[24px] font-extrabold text-navy-900 lg:text-[28px]">Carrière & emploi</h2>
        <p className="mt-1 text-[15px] text-ink-600">
          Préparez votre CV et faites-vous accompagner jusqu'à votre premier poste.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card padding="lg">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <FileUser className="h-5 w-5 text-navy-700" /> Générateur de CV
              </span>
            }
          />
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nom complet"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aminata Diop"
                autoComplete="name"
              />
              <Input
                label="Titre professionnel"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Développeuse web junior"
              />
            </div>
            <Textarea
              label="Profil"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Quelques lignes sur votre parcours et vos objectifs."
            />
            <Input
              label="Compétences"
              hint="Séparées par des virgules"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="React, TypeScript, Node.js"
            />
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-500">Aperçu</p>
          <div className="mt-3 flex-1 rounded-2xl border border-ink-100 bg-ink-50 p-5">
            <p className="text-[20px] font-extrabold text-navy-900">{name || "Votre nom"}</p>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-gold-700">
              {role || "Titre professionnel"}
            </p>
            {summary.trim() && <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">{summary}</p>}
            <div className="mt-4 border-t border-ink-200 pt-3">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-500">Compétences</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skillList.length ? (
                  skillList.map((s) => (
                    <Badge key={s} tone="info">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-[13px] text-ink-400">Ajoutez vos compétences</span>
                )}
              </div>
            </div>
          </div>
          <Button
            variant="primary"
            className="mt-4 self-start"
            icon={<Download className="h-4 w-4" />}
            onClick={exportPdf}
            disabled={!name.trim()}
          >
            Exporter en PDF
          </Button>
        </Card>
      </div>

      <div>
        <h3 className="text-[18px] font-bold text-navy-900">Accompagnement carrière</h3>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.title}>
              <Card className="h-full">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
                  {s.icon}
                </span>
                <p className="mt-3 text-[15px] font-bold text-navy-900">{s.title}</p>
                <p className="mt-0.5 text-[13.5px] text-ink-600">{s.text}</p>
              </Card>
            </li>
          ))}
        </ul>
        <Button
          variant="outline"
          className="mt-5"
          onClick={() => openQuote("ACADEMY", "Accompagnement carrière")}
          iconRight={<ArrowRight className="h-4 w-4" />}
        >
          Être accompagné
        </Button>
      </div>

      <Card padding="lg" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-[17px] font-bold text-navy-900">
            <Briefcase className="h-5 w-5 text-gold-600" aria-hidden="true" /> SEN AURA TECH recrute
          </p>
          <p className="mt-1 text-[14px] text-ink-600">
            Emplois, stages, missions freelance et bénévolat : postulez à nos offres ou déposez une candidature
            spontanée.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => navigate("rejoindre")}
          iconRight={<ArrowRight className="h-4 w-4" />}
        >
          Voir les offres
        </Button>
      </Card>
    </div>
  );
};
