import React from "react";
import { FitToWidth } from "@/shared/ui";
import { ambassadorLink } from "@/services/api/endpoints/ambassadors";
import { CardFace } from "./CardFace";

/**
 * Largeur de dessin : au-delà de 32rem, CardFace prend sa mise en page « grand format ». Sur mobile, la carte
 * entière est réduite d'un bloc (mêmes proportions, aucun texte tronqué) au lieu de passer en petit format.
 */
const CARD_WIDTH = 520;
/** Marges intérieures (px-8, pb-12) qui laissent de la place à l'ombre de la carte : la réduction rogne ce qui dépasse. */
const GUTTER_X = 32;

interface ReadOnlyAmbassadorCardProps {
  matricule: string;
  fullName: string;
  city: string;
  photoUrl?: string | null;
  className?: string;
}

/**
 * Recto de la carte officielle en lecture seule (vérification publique d'un ambassadeur) :
 * mêmes visuels que la carte de l'espace ambassadeur, sans export, sans changement de photo
 * et sans donnée privée (ni téléphone, ni email). Le QR encode le même lien public de vérification.
 */
export const ReadOnlyAmbassadorCard: React.FC<ReadOnlyAmbassadorCardProps> = ({
  matricule,
  fullName,
  city,
  photoUrl,
  className = "",
}) => {
  const year = new Date().getFullYear();
  return (
    <FitToWidth width={CARD_WIDTH + 2 * GUTTER_X} className={className}>
      <div className="@container px-8 pb-12 pt-4">
        <CardFace
          data={{
            ambassadorCode: matricule,
            fullName,
            phone: "",
            email: "",
            region: city || "Sénégal",
            roleTitle: "Apporteur d'affaires officiel",
            validUntil: `${year} – ${year + 1}`,
          }}
          side="front"
          code={matricule}
          photoUrl={photoUrl || undefined}
          referralLink={ambassadorLink(matricule)}
        />
      </div>
    </FitToWidth>
  );
};
