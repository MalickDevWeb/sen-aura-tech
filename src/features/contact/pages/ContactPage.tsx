import React, { useRef, useState } from "react";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { Button, Container, Input, PageHero, PhoneInput, Select, Textarea, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { longText, personName, phoneSN, shortText, useValidatedForm, z } from "@/shared/validation";
import { formatSenegalPhone, sanitizeSenegalPhoneInput } from "@/shared/utils/phoneValidator";
import { CONTACT_INFO, SOCIAL_LINKS, useOpenServiceLinks } from "@/shared/layouts/public/site-nav";
import { openExternal, supportWhatsAppLink } from "@/services/notifications";

/**
 * Formulaire de contact. Pas d'API publique de contact : la demande part sur WhatsApp (ou par e-mail),
 * le schéma ne sert donc qu'au navigateur (aucun serveur à revalider).
 */
const contactSchema = z.object({
  name: personName("Le nom complet"),
  phone: phoneSN(),
  service: shortText("Le service", { min: 0, max: 120, required: false }),
  message: longText("Le message", { min: 10, max: 2000 }),
});
type ContactValues = z.output<typeof contactSchema>;

export const ContactPage: React.FC = () => {
  const openServices = useOpenServiceLinks();
  const { navigate } = useSiteNav();
  const [form, setForm] = useState({ name: "", phone: "", service: "", message: "" });
  const [sent, setSent] = useState(false);
  const { errors, submit: validateAndRun, clearError } = useValidatedForm(contactSchema);
  const formRef = useRef<HTMLFormElement>(null);
  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = k === "phone" ? formatSenegalPhone(sanitizeSenegalPhoneInput(e.target.value)) : e.target.value;
      setForm((f) => ({ ...f, [k]: value }));
      clearError(k);
      setSent(false);
    };

  const text = (v: Pick<ContactValues, "name" | "phone" | "message"> & { service?: string } = form) =>
    ["Bonjour SEN AURA TECH,", v.service ? `Service : ${v.service}` : "", v.message, "", `${v.name} — ${v.phone}`]
      .filter((l, i) => l || i === 3)
      .join("\n");

  // Pas d'API publique de contact : la demande (validée) part sur WhatsApp.
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void validateAndRun(
      form,
      (data) => {
        openExternal(supportWhatsAppLink(text(data)));
        setSent(true);
      },
      formRef.current,
    );
  };
  const mailHref = `${SOCIAL_LINKS.email}?subject=${encodeURIComponent("Demande de devis")}&body=${encodeURIComponent(text())}`;

  return (
    <>
      <PageHero
        title="Nous Contacter"
        subtitle="Une question ? Une demande de devis ? Notre équipe est à votre écoute."
        image="/images/hero-dakar.webp"
        imageAlt="Dakar"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Contact" }]}
        onNavigate={navigate}
      />

      <Container className="grid gap-6 py-12 lg:grid-cols-[1fr_1.2fr] lg:py-16">
        {/* Coordonnées */}
        <div className="space-y-5">
          <ul className={`${cardClass} space-y-4 p-6`}>
            {[
              { Icon: Phone, label: CONTACT_INFO.phoneDisplay, sub: CONTACT_INFO.hours, href: CONTACT_INFO.phoneHref },
              { Icon: Mail, label: CONTACT_INFO.email, href: SOCIAL_LINKS.email },
              { Icon: MapPin, label: CONTACT_INFO.address },
              { Icon: Clock, label: "Réponse sous 24 h ouvrées" },
            ].map(({ Icon, label, sub, href }) => (
              <li key={label} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-500">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span>
                  {href ? (
                    <a href={href} className="text-[14.5px] font-semibold text-navy-900 hover:text-gold-700">
                      {label}
                    </a>
                  ) : (
                    <span className="text-[14.5px] font-semibold text-navy-900">{label}</span>
                  )}
                  {sub && <span className="block text-[12.5px] text-ink-600">{sub}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className={`${cardClass} overflow-hidden`}>
            <iframe
              title="SEN AURA TECH — Dakar"
              src="https://maps.google.com/maps?q=Dakar%2C%20S%C3%A9n%C3%A9gal&z=12&output=embed"
              className="h-[260px] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

        {/* Formulaire */}
        <form ref={formRef} onSubmit={submit} noValidate className={`${cardClass} space-y-4 p-6 lg:p-8`}>
          <div>
            <h2 className="text-[20px] font-extrabold text-navy-900">Demande de devis</h2>
            <p className="text-[13.5px] text-ink-600">Votre message part directement sur notre WhatsApp.</p>
          </div>
          <Input
            label="Nom complet"
            name="name"
            required
            maxLength={80}
            value={form.name}
            onChange={set("name")}
            error={errors.name}
            placeholder="Ex : Fatou Ndiaye"
            autoComplete="name"
          />
          <PhoneInput
            label="Téléphone / WhatsApp"
            name="phone"
            required
            value={form.phone}
            onChange={set("phone")}
            error={errors.phone}
          />
          <Select
            label="Service concerné"
            name="service"
            value={form.service}
            onChange={set("service")}
            error={errors.service}
            placeholder="Choisir (facultatif)"
            options={openServices.map((s) => ({ value: s.label, label: s.label }))}
          />
          <Textarea
            label="Votre message"
            name="message"
            required
            rows={5}
            maxLength={2000}
            value={form.message}
            onChange={set("message")}
            error={errors.message}
            placeholder="Décrivez votre besoin…"
          />

          <Button type="submit" variant="secondary" fullWidth iconRight={<Send className="h-4 w-4" />}>
            Envoyer ma demande
          </Button>
          <p className="text-center text-[12.5px] text-ink-600">
            Pas de WhatsApp ?{" "}
            <a href={mailHref} className="font-semibold text-navy-900 underline">
              Envoyer par e-mail
            </a>
          </p>
          {sent && (
            <p role="status" className="flex items-center gap-2 rounded-xl bg-ink-100 p-3 text-[13.5px] text-navy-900">
              <CheckCircle2 className="h-5 w-5 text-success-500" /> WhatsApp s'est ouvert avec votre message : il ne
              reste qu'à l'envoyer.
            </p>
          )}
        </form>
      </Container>
    </>
  );
};
