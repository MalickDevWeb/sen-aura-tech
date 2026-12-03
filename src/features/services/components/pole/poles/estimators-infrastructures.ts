/** Pôles : estimateurs du pôle Infrastructures Tech (vidéosurveillance, solaire). */
import { num, str } from "./estimator-helpers";
import type { PoleEstimator } from "./types";

const CAM_TYPES: Record<string, { price: number; label: string }> = {
  IP_FULL_HD: { price: 35000, label: "IP Full HD vision nocturne" },
  IP_4K_PTZ: { price: 110000, label: "IP 4K motorisée (PTZ)" },
  ANALOG: { price: 22000, label: "HD analogique (économique)" },
};

export const cameraEstimator: PoleEstimator = {
  id: "video",
  label: "Vidéosurveillance",
  title: "Estimez votre installation de caméras",
  subtitle: "Matériel, câblage, enregistreur, disque dur et configuration de l'application mobile compris.",
  fields: [
    { kind: "range", id: "count", label: "Nombre de caméras", min: 2, max: 32, unit: "caméras" },
    {
      kind: "choice",
      id: "camType",
      label: "Type de caméras",
      options: Object.entries(CAM_TYPES).map(([value, c]) => ({ value, label: c.label })),
    },
    {
      kind: "choice",
      id: "days",
      label: "Durée d'enregistrement",
      options: [
        { value: "15", label: "15 jours" },
        { value: "30", label: "30 jours", hint: "Recommandé" },
        { value: "60", label: "60 jours" },
      ],
    },
  ],
  initial: { count: 4, camType: "IP_FULL_HD", days: "30" },
  compute: (v, fmt) => {
    const count = num(v.count);
    const cam = CAM_TYPES[str(v.camType)] ?? CAM_TYPES.IP_FULL_HD;
    const nvr = count <= 8 ? 85000 : 160000;
    const hdd = num(v.days) > 15 ? 90000 : 50000;
    const cabling = count * 12000;
    const total = count * cam.price + cabling + nvr + hdd + 25000;
    return {
      amountFcfa: total,
      lines: [
        { label: `${count} caméras ${cam.label}`, value: fmt(count * cam.price) },
        { label: "Câblage Cat6 & pose", value: fmt(cabling) },
        { label: `Enregistreur ${count <= 8 ? "8" : "16/32"} voies + disque dur`, value: fmt(nvr + hdd) },
        { label: "Configuration appli mobile", value: fmt(25000) },
      ],
      quoteTitle: `Vidéosurveillance — ${count} caméras ${cam.label}, ${num(v.days)} jours d'enregistrement (estimation ${fmt(total)})`,
    };
  },
  resultLabel: "Estimation matériel & pose",
  cta: "Demander ce devis",
};

export const solarEstimator: PoleEstimator = {
  id: "solaire",
  label: "Énergie solaire",
  title: "Dimensionnez votre installation solaire",
  subtitle: "Indiquez la puissance de vos appareils et l'autonomie souhaitée sans soleil.",
  fields: [
    {
      kind: "range",
      id: "power",
      label: "Puissance des appareils",
      min: 500,
      max: 10000,
      step: 250,
      unit: "W",
      hint: "2 500 W ≈ réfrigérateur + climatiseur + TV + éclairage LED + ordinateurs",
    },
    { kind: "range", id: "hours", label: "Autonomie sur batteries", min: 4, max: 24, unit: "h" },
  ],
  initial: { power: 2500, hours: 12 },
  compute: (v, fmt) => {
    const power = num(v.power);
    const wh = power * num(v.hours);
    const panels = Math.ceil(wh / (550 * 5));
    const kva = Math.ceil((power * 1.3) / 1000);
    const batteries = Math.ceil(wh / (48 * 100 * 0.8));
    const total = panels * 110000 + kva * 250000 + batteries * 650000 + 300000;
    return {
      amountFcfa: total,
      lines: [
        { label: "Panneaux 550 W", value: `${panels}` },
        { label: "Onduleur hybride", value: `${kva} kVA` },
        { label: "Batteries lithium 48 V", value: `${batteries}` },
      ],
      quoteTitle: `Installation solaire — ${power} W, ${num(v.hours)} h d'autonomie, onduleur ${kva} kVA (estimation ${fmt(total)})`,
    };
  },
  resultLabel: "Estimation globale posée",
  cta: "Demander ce devis",
};
