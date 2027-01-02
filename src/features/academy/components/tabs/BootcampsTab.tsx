import React, { useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Rocket, Users } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { Badge, Button, Card, Dialog, EmptyState, Input, PhoneInput, Select, RevealItem } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { bootcampApplicationMessage, openExternal, supportWhatsAppLink } from "@/services/notifications";
import { cloudinaryImage } from "@/shared/utils/media";

const LEVELS = [
  { value: "Débutant", label: "Débutant passionné" },
  { value: "Intermédiaire", label: "Intermédiaire avec des bases" },
  { value: "Reconversion", label: "Reconversion professionnelle" },
];

export const BootcampsTab: React.FC = () => {
  const { navigate } = useSiteNav();
  const config = useSystemConfig();
  const bootcampsConfig = config.academy.bootcamps;
  const bootcamps = (bootcampsConfig.items ?? []).filter((b) => b.active !== false);
  const perks = (bootcampsConfig.perks ?? []).filter((p) => p.trim().length > 0);
  const [track, setTrack] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", experience: "Débutant" });

  const open = (t: string) => {
    setTrack(t);
    setSent(false);
  };

  const openLink = (url?: string) => {
    if (url?.trim()) openExternal(url.trim());
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    openExternal(supportWhatsAppLink(bootcampApplicationMessage({ track: track || "", ...form })));
    setSent(true);
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h2 className="font-display text-[24px] font-extrabold text-navy-900 lg:text-[28px]">
          {bootcampsConfig.title}
        </h2>
        {bootcampsConfig.subtitle && <p className="mt-1 text-[15px] text-ink-600">{bootcampsConfig.subtitle}</p>}
        {perks.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {perks.map((p) => (
              <li key={p}>
                <Badge tone="info">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {p}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      {bootcamps.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {bootcamps.map((b, i) => (
            <RevealItem key={b.id || b.title} index={i}>
              <Card interactive className="flex h-full flex-col">
                {b.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cloudinaryImage(b.imageUrl, 960)}
                    alt={`Visuel du bootcamp ${b.title}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="-mx-4 -mt-4 mb-4 h-40 w-[calc(100%+2rem)] rounded-t-xl object-cover"
                  />
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="gold">{b.tag}</Badge>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-600">
                    <CalendarDays className="h-3.5 w-3.5" /> {b.duration}
                  </span>
                </div>
                <h3 className="mt-3 text-[16.5px] font-bold leading-snug text-navy-900">{b.title}</h3>
                <p className="mt-1 flex-1 text-[13.5px] text-ink-600">{b.desc}</p>
                <div className="mt-5 space-y-2">
                  {b.directRegistration !== false && (
                    <Button variant="secondary" fullWidth onClick={() => open(b.title)}>
                      Postuler sur SEN AURA TECH
                    </Button>
                  )}
                  {b.externalUrl?.trim() && (
                    <Button variant="outline" fullWidth onClick={() => openLink(b.externalUrl)}>
                      S'inscrire sur le lien
                    </Button>
                  )}
                  {b.whatsappUrl?.trim() && (
                    <Button variant="outline" fullWidth onClick={() => openLink(b.whatsappUrl)}>
                      WhatsApp individuel
                    </Button>
                  )}
                  {b.whatsappGroupUrl?.trim() && (
                    <Button variant="outline" fullWidth onClick={() => openLink(b.whatsappGroupUrl)}>
                      Rejoindre le groupe WhatsApp
                    </Button>
                  )}
                </div>
              </Card>
            </RevealItem>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={<Rocket className="h-7 w-7" />}
          title="Aucun bootcamp ouvert pour le moment"
          text="De nouvelles cohortes seront bientôt annoncées. Contactez-nous ou découvrez nos formations continues."
        />
      )}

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
