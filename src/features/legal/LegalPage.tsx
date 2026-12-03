/**
 * Pages légales : mentions légales, politique de confidentialité, conditions générales.
 * Les informations de l'entreprise viennent des réglages de l'administration (Paramètres → Informations légales) :
 * un champ vide n'est jamais affiché, aucune valeur n'est inventée.
 * Textes à faire relire par un conseil juridique avant l'ouverture au public.
 */
import React from "react";
import { Container, PageHero } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { useSystemConfig, type SystemConfig } from "@/config/system-config";

export type LegalKind = "mentions_legales" | "confidentialite" | "conditions_generales";

const TITLES: Record<LegalKind, string> = {
  mentions_legales: "Mentions légales",
  confidentialite: "Politique de confidentialité",
  conditions_generales: "Conditions générales d'utilisation et de vente",
};

/** Ligne « libellé : valeur », masquée si la valeur est vide. */
const Info: React.FC<{ label: string; value?: string | null }> = ({ label, value }) =>
  value?.trim() ? (
    <li>
      <span className="font-semibold text-navy-900">{label} :</span> {value}
    </li>
  ) : null;

const Block: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="font-display text-[19px] font-extrabold text-navy-900">{title}</h2>
    <div className="space-y-2 text-[15px] leading-relaxed text-ink-700 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
      {children}
    </div>
  </section>
);

function MentionsLegales({ c }: { c: SystemConfig }) {
  const l = c.legal;
  return (
    <>
      <Block title="Éditeur du site">
        <ul>
          <Info label="Raison sociale" value={l.companyName} />
          <Info label="Forme juridique" value={l.legalForm} />
          <Info label="Siège social" value={l.headOffice || c.contacts.address} />
          <Info label="NINEA" value={l.ninea} />
          <Info label="RCCM" value={l.rccm} />
          <Info label="Téléphone" value={c.contacts.phone} />
          <Info label="E-mail" value={c.contacts.email} />
          <Info label="Directeur de la publication" value={l.publicationDirector} />
        </ul>
      </Block>
      <Block title="Hébergement">
        <ul>
          <Info label="Hébergeur" value={l.hostName} />
          <Info label="Adresse" value={l.hostAddress} />
        </ul>
      </Block>
      <Block title="Propriété intellectuelle">
        <p>
          Le nom, le logo, les textes, visuels et le code de ce site sont la propriété de{" "}
          {l.companyName || "SEN AURA TECH"} ou de leurs auteurs. Toute reproduction sans autorisation écrite préalable
          est interdite.
        </p>
      </Block>
      <Block title="Responsabilité">
        <p>
          Les informations publiées sont fournies à titre indicatif et peuvent évoluer. Les prix et délais définitifs
          sont ceux indiqués dans le devis, la commande ou la proposition acceptée.
        </p>
      </Block>
    </>
  );
}

function Confidentialite({ c }: { c: SystemConfig }) {
  const contact = c.legal.dataProtectionEmail || c.contacts.email;
  return (
    <>
      <Block title="Données que nous collectons">
        <ul>
          <li>Identité et contact : nom, numéro de téléphone, e-mail, région.</li>
          <li>
            Votre activité sur la plateforme : demandes de devis, commandes, réservations, inscriptions aux formations,
            messages au support.
          </li>
          <li>
            Pour les professionnels, vendeurs, formateurs, ambassadeurs et partenaires : les informations de leur profil
            et de leurs activités.
          </li>
          <li>Votre code PIN n'est jamais conservé en clair : seule une empreinte chiffrée est enregistrée.</li>
        </ul>
      </Block>
      <Block title="Pourquoi nous les utilisons">
        <ul>
          <li>Créer et sécuriser votre compte, vous permettre de vous connecter.</li>
          <li>Traiter vos devis, commandes, paiements, réservations et formations.</li>
          <li>Vous contacter au sujet de vos demandes (téléphone, WhatsApp, e-mail).</li>
          <li>Délivrer et permettre la vérification des certificats et badges officiels.</li>
        </ul>
      </Block>
      <Block title="Qui y a accès">
        <p>
          L'équipe SEN AURA TECH, et uniquement pour ce qui les concerne : le professionnel, le vendeur ou le formateur
          avec qui vous êtes en relation. Nos prestataires techniques (hébergement du site, stockage des images)
          traitent les données pour notre compte. Vos données ne sont jamais vendues.
        </p>
        <p>
          La vérification publique d'un certificat, d'un ambassadeur ou d'un partenaire n'affiche que le nom, la ville,
          le numéro et le statut : jamais le téléphone ni l'e-mail.
        </p>
      </Block>
      <Block title="Stockage dans votre navigateur">
        <p>
          Le site enregistre localement votre session, votre panier, le thème (clair / sombre) et la devise choisie,
          pour vous éviter de les ressaisir.
        </p>
      </Block>
      <Block title="Vos droits">
        <p>
          Conformément à la loi sénégalaise n° 2008-12 du 25 janvier 2008 sur la protection des données à caractère
          personnel, vous pouvez demander l'accès, la rectification ou la suppression de vos données, ou vous opposer à
          leur utilisation.
          {contact ? (
            <>
              {" "}
              Écrivez-nous à{" "}
              <a href={`mailto:${contact}`} className="font-semibold text-navy-900 underline">
                {contact}
              </a>
              .
            </>
          ) : null}{" "}
          Vous pouvez aussi saisir la Commission de Protection des Données Personnelles (CDP).
        </p>
      </Block>
    </>
  );
}

function ConditionsGenerales({ c }: { c: SystemConfig }) {
  const name = c.legal.companyName || "SEN AURA TECH";
  return (
    <>
      <Block title="1. Objet">
        <p>
          Les présentes conditions encadrent l'utilisation de la plateforme {name} : demandes de devis, boutique,
          Marketplace des Pros, Academy, programmes Ambassadeurs et Partenaires.
        </p>
      </Block>
      <Block title="2. Compte">
        <p>
          La création d'un espace client est gratuite. Vous êtes responsable de la confidentialité de votre code PIN.
          Les profils Prestataire, Vendeur et Formateur sont étudiés par notre équipe avant activation et peuvent
          relever d'une formule d'abonnement.
        </p>
      </Block>
      <Block title="3. Devis">
        <p>
          Une demande de devis est gratuite et sans engagement. La proposition chiffrée envoyée par notre équipe indique
          son prix et sa durée de validité ; elle n'engage les deux parties qu'après votre acceptation depuis votre
          espace.
        </p>
      </Block>
      <Block title="4. Commandes et paiement">
        <ul>
          <li>Les prix sont indiqués en francs CFA. Le paiement se fait par Wave ou Orange Money.</li>
          <li>
            Une commande est enregistrée « en attente » ; elle est confirmée lorsque notre équipe a constaté le
            paiement.
          </li>
          <li>
            Une commande peut être annulée tant qu'elle n'a pas été expédiée. Une fois livrée, elle ne peut plus être
            annulée.
          </li>
          <li>
            Les produits des boutiques partenaires sont vendus par ces boutiques ; chaque vendeur traite ses articles.
          </li>
        </ul>
      </Block>
      <Block title="5. Marketplace des Pros">
        <p>
          {name} met en relation clients et professionnels vérifiés par son équipe. La réservation est confirmée par le
          professionnel ; l'intervention est réalisée sous sa responsabilité.
        </p>
      </Block>
      <Block title="6. Academy">
        <p>
          L'accès à une formation payante est ouvert après confirmation du paiement. Le certificat est délivré à l'issue
          de la formation complète ; il porte un numéro unique vérifiable en ligne.
        </p>
      </Block>
      <Block title="7. Ambassadeurs et partenaires">
        <p>
          Les commissions sont calculées sur les projets signés et acquises lorsque le client a payé. Les retraits sont
          versés par Wave ou Orange Money après validation de notre équipe. Un badge ou un matricule peut être suspendu
          en cas d'usage abusif.
        </p>
      </Block>
      <Block title="8. Droit applicable">
        <p>
          Les présentes conditions sont soumises au droit sénégalais. En cas de difficulté, contactez-nous d'abord :
          nous rechercherons une solution amiable{c.contacts.email ? ` (${c.contacts.email})` : ""}.
        </p>
      </Block>
    </>
  );
}

export const LegalPage: React.FC<{ kind: LegalKind }> = ({ kind }) => {
  const { navigate } = useSiteNav();
  const config = useSystemConfig();
  return (
    <>
      <PageHero
        title={TITLES[kind]}
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: TITLES[kind] }]}
        onNavigate={navigate}
      />
      <Container className="py-12 lg:py-16">
        <article className="mx-auto max-w-3xl space-y-8">
          {kind === "mentions_legales" && <MentionsLegales c={config} />}
          {kind === "confidentialite" && <Confidentialite c={config} />}
          {kind === "conditions_generales" && <ConditionsGenerales c={config} />}
          <p className="border-t border-ink-100 pt-4 text-[13px] text-ink-500">
            Autres documents :{" "}
            {(Object.keys(TITLES) as LegalKind[])
              .filter((k) => k !== kind)
              .map((k, i) => (
                <React.Fragment key={k}>
                  {i > 0 && " · "}
                  <button
                    type="button"
                    onClick={() => navigate(k)}
                    className="font-semibold text-navy-900 underline-offset-2 hover:underline"
                  >
                    {TITLES[k]}
                  </button>
                </React.Fragment>
              ))}
          </p>
        </article>
      </Container>
    </>
  );
};
