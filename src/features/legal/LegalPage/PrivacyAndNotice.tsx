import type { SystemConfig } from "@/config/system-config";
import { Block, Info } from "./blocks";

/** Mentions légales : éditeur, hébergement, propriété intellectuelle, responsabilité. */
export function MentionsLegales({ c }: { c: SystemConfig }) {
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

/** Politique de confidentialité : données collectées, usages, accès, stockage local, droits. */
export function Confidentialite({ c }: { c: SystemConfig }) {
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
