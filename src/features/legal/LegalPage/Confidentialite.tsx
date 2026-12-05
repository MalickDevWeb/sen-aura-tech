/**
 * Politique de confidentialité (loi sénégalaise n° 2008-12) : responsable, données, finalités, destinataires,
 * hébergement et transferts hors du Sénégal, durées de conservation, cookies, sécurité, droits, déclaration CDP.
 * Les prestataires sont listés dans HEBERGEURS : à tenir à jour si un hébergement change de pays.
 */
import type { SystemConfig } from "@/config/system-config";
import { Block } from "./blocks";

/** Prestataires techniques qui traitent des données pour le compte de l'éditeur, et pays de traitement. */
const HEBERGEURS = [
  { nom: "Neon", role: "base de données", pays: "États-Unis" },
  { nom: "Render (réseau Cloudflare)", role: "serveur de l'application", pays: "États-Unis" },
  { nom: "Vercel", role: "pages du site", pays: "États-Unis (réseau mondial)" },
  { nom: "Cloudinary", role: "images et documents téléversés", pays: "États-Unis" },
  { nom: "Sentry", role: "signalement des erreurs techniques", pays: "États-Unis" },
];

export function Confidentialite({ c }: { c: SystemConfig }) {
  const l = c.legal;
  const contact = l.dataProtectionEmail || c.contacts.email;
  const lien = contact ? (
    <a href={`mailto:${contact}`} className="font-semibold text-navy-900 underline">
      {contact}
    </a>
  ) : null;
  return (
    <>
      <Block title="Responsable du traitement">
        <p>
          {l.companyName || "SEN AURA TECH"}, {l.headOffice || c.contacts.address}.{" "}
          {lien ? <>Contact pour vos données personnelles : {lien}.</> : null}
        </p>
      </Block>
      <Block title="Données que nous collectons">
        <ul>
          <li>Identité et contact : nom, numéro de téléphone, e-mail, région.</li>
          <li>
            Votre activité sur la plateforme : demandes de devis, commandes, paiements, réservations, inscriptions aux
            formations, messages au support, candidatures (CV).
          </li>
          <li>
            Pour les professionnels, vendeurs, formateurs, ambassadeurs et partenaires : les informations de leur profil
            et de leurs activités.
          </li>
          <li>
            Sécurité : l'adresse IP d'une connexion échouée, pour bloquer les tentatives répétées. Votre code PIN n'est
            jamais conservé en clair : seule une empreinte chiffrée est enregistrée.
          </li>
        </ul>
      </Block>
      <Block title="Pourquoi nous les utilisons">
        <ul>
          <li>Créer et sécuriser votre compte, vous permettre de vous connecter.</li>
          <li>Traiter vos devis, commandes, paiements, réservations et formations.</li>
          <li>Vous contacter au sujet de vos demandes (téléphone, WhatsApp, e-mail).</li>
          <li>Délivrer et permettre la vérification des certificats et badges officiels.</li>
          <li>Protéger la plateforme contre la fraude et corriger les erreurs techniques.</li>
        </ul>
      </Block>
      <Block title="Qui y a accès">
        <p>
          L'équipe SEN AURA TECH, et uniquement pour ce qui les concerne : le professionnel, le vendeur ou le formateur
          avec qui vous êtes en relation, et l'opérateur de paiement que vous choisissez (Wave, Orange Money). Vos
          données ne sont jamais vendues.
        </p>
        <p>
          La vérification publique d'un certificat, d'un ambassadeur ou d'un partenaire n'affiche que le nom, la ville,
          le numéro et le statut : jamais le téléphone ni l'e-mail.
        </p>
      </Block>
      <Block title="Hébergement et transferts hors du Sénégal">
        <p>Nos prestataires techniques traitent les données pour notre compte, hors du Sénégal :</p>
        <ul>
          {HEBERGEURS.map((h) => (
            <li key={h.nom}>
              {h.nom} : {h.role} ({h.pays}).
            </li>
          ))}
        </ul>
        <p>
          Les échanges sont chiffrés (HTTPS). Ces transferts sont déclarés à la Commission de Protection des Données
          Personnelles (CDP).
        </p>
      </Block>
      <Block title="Durée de conservation">
        <ul>
          <li>Compte et profil : tant que le compte est ouvert.</li>
          <li>
            À la suppression du compte, le nom, le téléphone et l'e-mail sont effacés aussitôt (« Compte supprimé ») ;
            factures et paiements restent conservés 10 ans, comme l'impose le droit comptable (OHADA).
          </li>
          <li>Candidatures (CV) : 2 ans au plus, puis effacées.</li>
          <li>Adresses IP des connexions échouées et journal de sécurité : 12 mois au plus.</li>
        </ul>
      </Block>
      <Block title="Cookies et stockage dans votre navigateur">
        <ul>
          <li>
            Un cookie de session sécurisé (7 jours), illisible par les scripts du site, sert uniquement à vous garder
            connecté. Aucun cookie publicitaire ni de mesure d'audience.
          </li>
          <li>
            Votre navigateur garde votre panier, le thème (clair / sombre), la devise choisie et un éventuel code de
            parrainage, pour vous éviter de les ressaisir.
          </li>
        </ul>
      </Block>
      <Block title="Vos droits">
        <p>
          Conformément à la loi sénégalaise n° 2008-12 du 25 janvier 2008 sur la protection des données à caractère
          personnel, vous pouvez demander l'accès, la rectification ou la suppression de vos données, ou vous opposer à
          leur utilisation.{lien ? <> Écrivez-nous à {lien}.</> : null} Vous pouvez aussi saisir la Commission de
          Protection des Données Personnelles (CDP).
        </p>
        {l.cdpDeclaration ? <p>Traitement déclaré à la CDP sous le n° {l.cdpDeclaration}.</p> : null}
      </Block>
    </>
  );
}
