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
