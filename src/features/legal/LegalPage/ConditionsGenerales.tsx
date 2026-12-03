import type { SystemConfig } from "@/config/system-config";
import { Block } from "./blocks";

/** Conditions générales d'utilisation et de vente. */
export function ConditionsGenerales({ c }: { c: SystemConfig }) {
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
