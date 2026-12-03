import React, { useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Rocket, Users } from "lucide-react";
import { Badge, Button, Card, Dialog, Input, PhoneInput, Select, RevealItem } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { redirectToWhatsAppPayment } from "@/services/notifications/whatsappHelper";

const BOOTCAMPS = [
  {
    title: "Bootcamp Web Fullstack Next.js",
    duration: "12 semaines",
    tag: "Code & Cloud",
    desc: "De zéro à développeur opérationnel, prêt pour l'embauche.",
  },
  {
    title: "Bootcamp IA générative & Agents",
    duration: "14 semaines",
    tag: "IA & RAG",
    desc: "API Gemini, LangChain, n8n et fine-tuning sur des cas réels.",
  },
  {
    title: "Bootcamp DevOps & Cloud",
    duration: "16 semaines",
    tag: "DevOps",
    desc: "Docker, Kubernetes, CI/CD et infrastructures haute disponibilité.",
  },
];

const PERKS = ["Projets réels d'entreprises", "Mentorat quotidien", "Demo Day avec des recruteurs"];

const LEVELS = [
  { value: "Débutant", label: "Débutant passionné" },
  { value: "Intermédiaire", label: "Intermédiaire avec des bases" },
  { value: "Reconversion", label: "Reconversion professionnelle" },
];

export const BootcampsTab: React.FC = () => {
  const { navigate } = useSiteNav();
  const [track, setTrack] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", experience: "Débutant" });

  const open = (t: string) => {
    setTrack(t);
    setSent(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = `🚀 *CANDIDATURE BOOTCAMP SEN AURA ACADEMY*\n\nTrack sélectionné : *${track}*\n👤 Candidat : *${form.name}*\n📧 Email : ${form.email}\n📞 Téléphone/WhatsApp : *+221 ${form.phone}*\n🎯 Niveau actuel : ${form.experience}\n\nJe souhaite valider ma candidature et les modalités de paiement mobile (Wave / Orange Money).`;
    redirectToWhatsAppPayment(msg);
    setSent(true);
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-[24px] font-extrabold text-navy-900 lg:text-[28px]">Bootcamps intensifs</h2>
        <p className="mt-1 text-[15px] text-ink-600">
          12 à 16 semaines d'immersion, avec des projets d'entreprises sénégalaises et un accès direct aux recruteurs.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {PERKS.map((p) => (
            <li key={p}>
              <Badge tone="info">
                <CheckCircle2 className="h-3.5 w-3.5" /> {p}
              </Badge>
            </li>
          ))}
        </ul>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BOOTCAMPS.map((b, i) => (
          <RevealItem key={b.title} index={i}>
            <Card interactive className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="gold">{b.tag}</Badge>
                <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-600">
                  <CalendarDays className="h-3.5 w-3.5" /> {b.duration}
                </span>
              </div>
              <h3 className="mt-3 text-[16.5px] font-bold leading-snug text-navy-900">{b.title}</h3>
              <p className="mt-1 flex-1 text-[13.5px] text-ink-600">{b.desc}</p>
              <Button variant="secondary" fullWidth className="mt-5" onClick={() => open(b.title)}>
                Postuler
              </Button>
            </Card>
          </RevealItem>
        ))}
      </ul>

      <Card padding="lg" className="flex flex-col items-start gap-4 bg-gold-50 sm:flex-row sm:items-center">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
          <Rocket className="h-6 w-6" />
        </span>
        <div className="flex-1">
          <p className="text-[17px] font-bold text-navy-900">Programme « 1 semaine = 1 application = 1 solution »</p>
          <p className="text-[13.5px] text-ink-600">
            Chaque semaine, une application concrète construite de bout en bout.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => navigate("une_semaine_une_solution")}
          iconRight={<ArrowRight className="h-4 w-4" />}
        >
          Découvrir
        </Button>
      </Card>

      <Dialog
        open={!!track}
        onClose={() => setTrack(null)}
        title={sent ? "Candidature envoyée" : "Candidature bootcamp"}
        description={sent ? undefined : (track ?? undefined)}
      >
        {sent ? (
          <div className="flex flex-col items-center py-2 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-100 text-gold-700">
              <Users className="h-7 w-7" />
            </span>
            <p className="mt-3 text-[14px] text-ink-600">
              Votre dossier pour « {track} » a été transmis sur WhatsApp. Notre équipe pédagogique vous recontacte sous
              24 h pour le test d'admission.
            </p>
            <Button variant="primary" className="mt-5" onClick={() => setTrack(null)}>
              Fermer
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <Input
              label="Nom et prénom"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              autoComplete="name"
            />
            <Input
              label="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
            />
            <PhoneInput
              label="Téléphone / WhatsApp"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Select
              label="Niveau actuel"
              options={LEVELS}
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
            />
            <Button type="submit" variant="primary" fullWidth size="lg">
              Envoyer ma candidature
            </Button>
            <p className="text-center text-[12.5px] text-ink-500">
              Votre candidature est envoyée à notre équipe via WhatsApp.
            </p>
          </form>
        )}
      </Dialog>
    </div>
  );
};
