/**
 * Page publique « Ouvrir ma boutique » (/vendre) : 30 jours gratuits, trois étapes, puis la création du compte.
 * « Créer ma boutique » ouvre la fenêtre de création de compte habituelle, rôle « Boutique & Vendeur » déjà choisi
 * (signupIntent) : aucun formulaire en double. Un vendeur déjà connecté va directement à son espace.
 */
import React from "react";
import { ArrowRight, Camera, Check, Gift, MessageCircle } from "lucide-react";
import { signupIntent, useSession, useSiteNav } from "@/shared/shell";
import { supportWhatsAppLink } from "@/services/notifications/contact";
import { Badge, Button, Container, PageHero, cardClass } from "@/shared/ui";

const STEPS = [
  { title: "Je crée mon compte vendeur", text: "Nom, téléphone WhatsApp et code PIN : 2 minutes." },
  { title: "Ma boutique est vérifiée", text: "L'équipe vérifie la boutique et me répond sur WhatsApp." },
  { title: "J'ajoute mes produits", text: "Une photo, un prix, un stock : le produit apparaît dans la Boutique." },
];

const ASKED = ["Votre nom complet", "Votre téléphone WhatsApp", "Un code PIN à 4 chiffres"];

export const SellPage: React.FC = () => {
  const { navigate, openAuth } = useSiteNav();
  const session = useSession();
  const isSeller = session.isLoggedIn && session.role === "VENDEUR";
  const start = () => {
    if (isSeller) return navigate("dashboard");
    signupIntent.save("VENDEUR");
    openAuth({ toDashboard: true });
  };

  return (
    <div className="bg-ink-50 pb-16">
      <PageHero
        title="Vendez vos produits dans tout le Sénégal"
        subtitle="Votre boutique en ligne, vos commandes, vos factures : tout depuis votre téléphone."
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Ouvrir ma boutique" }]}
        onNavigate={navigate}
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-4 py-2 text-[14px] font-extrabold text-navy-950">
          <Gift className="h-[18px] w-[18px]" aria-hidden="true" /> 30 jours gratuits
        </span>
      </PageHero>

      <Container className="grid gap-6 pt-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12 lg:pt-12">
        <section aria-labelledby="sell-how">
          <h2 id="sell-how" className="font-display text-[20px] font-extrabold text-navy-900 lg:text-[26px]">
            Comment ça marche
          </h2>
          <ol className="mt-3 space-y-1 lg:mt-5 lg:space-y-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3 py-2.5">
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold text-navy-900 ${i === 0 ? "bg-gold-500" : "bg-ink-200"}`}
                >
                  {i + 1}
                </span>
                <span>
                  <span className="block text-[15px] font-bold text-navy-900 lg:text-[16.5px]">{s.title}</span>
                  <span className="mt-0.5 block text-[13.5px] text-ink-600 lg:text-[14.5px]">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="space-y-5 lg:row-span-2">
          <section aria-labelledby="sell-start" className={`${cardClass} p-5 lg:p-6`}>
            <h2 id="sell-start" className="font-display text-[18px] font-extrabold text-navy-900 lg:text-[20px]">
              {isSeller ? "Votre boutique est ouverte" : "Ma boutique"}
            </h2>
            {!isSeller && (
              <ul className="mt-3 space-y-2">
                {ASKED.map((a) => (
                  <li key={a} className="flex items-center gap-2.5 text-[14px] text-ink-700">
                    <Check className="h-4 w-4 shrink-0 text-success-500" aria-hidden="true" /> {a}
                  </li>
                ))}
              </ul>
            )}
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              className="mt-5"
              onClick={start}
              iconRight={<ArrowRight className="h-4 w-4" />}
            >
              {isSeller ? "Aller à mon espace vendeur" : "Créer ma boutique"}
            </Button>
            <p className="mt-3 text-center text-[12.5px] leading-relaxed text-ink-600">
              Sans engagement. Après 30 jours, vous choisissez de continuer ou non.
            </p>
          </section>

          <a
            href={supportWhatsAppLink("Bonjour SEN AURA TECH, j'aimerais ouvrir ma boutique sur votre site.")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-whatsapp/40 bg-white text-[14px] font-bold text-navy-900 transition-colors hover:bg-ink-100"
          >
            <MessageCircle className="h-[18px] w-[18px] text-success-500" aria-hidden="true" /> Une question ?
            Écrivez-nous
          </a>
        </div>

        <section
          aria-labelledby="sell-next"
          className="rounded-[20px] border border-dashed border-ink-300 bg-white p-4 lg:p-5"
        >
          <h2 id="sell-next" className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-600">
            Ensuite, dans mon espace
          </h2>
          <div className="mt-3 flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-[84px] w-[84px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-navy-50 text-[11.5px] font-bold text-navy-900"
            >
              <Camera className="h-[26px] w-[26px]" /> Photo
            </span>
            <span className="min-w-0 flex-1 space-y-1.5">
              <span className="block text-[15px] font-bold text-navy-900">Ajouter un produit</span>
              <span className="block text-[13px] text-ink-600">Prix en FCFA · Stock disponible</span>
              <Badge tone="success">Visible dans la Boutique</Badge>
            </span>
          </div>
        </section>
      </Container>
    </div>
  );
};
