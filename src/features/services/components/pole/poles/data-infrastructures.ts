/** Pôles : contenu de la page « infrastructures ». */
import { Bell, Camera, KeyRound, Network, Sun, Waypoints } from "lucide-react";
import { cameraEstimator, solarEstimator } from "./estimators";
import type { PoleData } from "./types";

export const INFRASTRUCTURES_POLE: PoleData = {
  pole: "INFRASTRUCTURES_TECHNIQUES",
  tab: "infrastructures_techniques",
  name: "Infrastructures Tech",
  hero: {
    title: "Infrastructures Tech",
    tagline: "Sécurisez, connectez, alimentez !",
    text: "Étude, fourniture, installation et maintenance de vos équipements de sécurité, réseaux et énergie partout au Sénégal.",
    image: "/images/pages/infrastructures.webp",
    banner: {
      src: "/images/banners/infrastructures-techniques-large.webp",
      alt: "Infrastructures Tech SEN AURA TECH : des infrastructures fiables pour une performance durable. Serveurs et cloud, sécurité réseau, réseaux et connectivité, infrastructure sur mesure.",
      width: 2172,
      height: 724,
    },
  },
  offers: {
    title: "Nos Offres",
    subtitle: "Des installations fiables, posées par des techniciens certifiés",
    items: [
      {
        icon: Camera,
        title: "Vidéosurveillance IP",
        text: "Caméras HD et 4K, enregistreurs, consultation à distance sur mobile.",
      },
      {
        icon: Waypoints,
        title: "Fibre Optique",
        text: "Tirage, soudure et raccordement de fibre pour bâtiments et sites.",
      },
      {
        icon: Network,
        title: "Réseaux & Wi-Fi",
        text: "Câblage structuré, baies, Wi-Fi professionnel et téléphonie IP.",
      },
      { icon: KeyRound, title: "Contrôle d'Accès", text: "Badges, biométrie, interphones et pointage du personnel." },
      {
        icon: Sun,
        title: "Énergie Solaire",
        text: "Kits et centrales photovoltaïques, onduleurs et batteries lithium.",
      },
      {
        icon: Bell,
        title: "Alarme & Sécurité",
        text: "Alarmes anti-intrusion, détection incendie et télésurveillance.",
      },
    ],
  },
  expertise: {
    title: "Nos Domaines d'Intervention",
    subtitle: "De l'étude technique à la maintenance",
    image: "/images/pages/banner-network.webp",
    items: [
      "Vidéosurveillance & contrôle d'accès",
      "Fibre optique & réseaux informatiques",
      "Téléphonie IP & standard (IPBX)",
      "Énergie solaire & électricité technique",
      "Domotique & bâtiment connecté",
      "Alarmes & détection incendie",
      "Maintenance préventive & SAV",
      "Location de matériel technique",
    ],
  },
  why: {
    image: "/images/pages/conseil.webp",
    items: ["Techniciens certifiés", "Matériel garanti", "Intervention rapide & SAV"],
  },
  estimators: [cameraEstimator, solarEstimator],
  estimatorSection: {
    button: "Estimer mon installation",
    title: "Nos simulateurs",
    subtitle: "Estimez votre installation, puis envoyez-la en demande de devis en un clic.",
  },
  related: [
    { label: "Matériel en Boutique", tab: "boutique" },
    { label: "Trouver un technicien", tab: "marketplace" },
  ],
};
