import React, { useState } from "react";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { Container, PageHero, buttonClass, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CONTACT_INFO, SERVICE_LINKS, SOCIAL_LINKS, whatsappLink } from "@/shared/layouts/public/site-nav";

const field =
  "h-11 w-full rounded-xl border border-ink-200 bg-white px-4 text-[14px] text-navy-900 placeholder:text-ink-400 focus:border-navy-900 focus:outline-none";

export const ContactPage: React.FC = () => {
  const { navigate } = useSiteNav();
  const [form, setForm] = useState({ name: "", phone: "", service: "", message: "" });
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const text = () =>
    [
      "Bonjour SEN AURA TECH,",
      form.service ? `Service : ${form.service}` : "",
      form.message,
      "",
      `${form.name} — ${form.phone}`,
    ]
      .filter((l, i) => l || i === 3)
      .join("\n");

  // Pas d'API publique de contact : la demande part sur WhatsApp (ou par e-mail).
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    window.open(whatsappLink(text()), "_blank", "noopener,noreferrer");
    setSent(true);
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
        <form onSubmit={submit} className={`${cardClass} space-y-4 p-6 lg:p-8`}>
          <div>
            <h2 className="text-[20px] font-extrabold text-navy-900">Demande de devis</h2>
            <p className="text-[13.5px] text-ink-600">Votre message part directement sur notre WhatsApp.</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold text-navy-900">Nom complet *</span>
            <input required value={form.name} onChange={set("name")} className={field} placeholder="Ex : Fatou Ndiaye" autoComplete="name" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold text-navy-900">Téléphone *</span>
            <input required type="tel" value={form.phone} onChange={set("phone")} className={field} placeholder="+221 77 000 00 00" autoComplete="tel" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold text-navy-900">Service concerné</span>
            <select value={form.service} onChange={set("service")} className={field}>
              <option value="">Choisir (facultatif)</option>
              {SERVICE_LINKS.map((s) => (
                <option key={s.tab} value={s.label}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-semibold text-navy-900">Votre message *</span>
            <textarea
              required
              rows={5}
              value={form.message}
              onChange={set("message")}
              className={`${field} h-auto py-3`}
              placeholder="Décrivez votre besoin…"
            />
          </label>

          <button type="submit" className={buttonClass("secondary", "md", "w-full")}>
            Envoyer ma demande <Send className="h-4 w-4" />
          </button>
          <p className="text-center text-[12.5px] text-ink-600">
            Pas de WhatsApp ?{" "}
            <a href={mailHref} className="font-semibold text-navy-900 underline">
              Envoyer par e-mail
            </a>
          </p>
          {sent && (
            <p role="status" className="flex items-center gap-2 rounded-xl bg-ink-100 p-3 text-[13.5px] text-navy-900">
              <CheckCircle2 className="h-5 w-5 text-success-500" /> WhatsApp s'est ouvert avec votre message : il ne reste qu'à l'envoyer.
            </p>
          )}
        </form>
      </Container>
    </>
  );
};
