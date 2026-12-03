import React, { useState } from "react";
import { Calculator, Cpu, Globe, Send, Share2, Target, TrendingUp, UserPlus } from "lucide-react";
import { Button, Card, CardHeader, PriceDisplay, SectionHeading, cardClass } from "@/shared/ui";

/** Barème des commissions apporteur (taux appliqué au montant signé). */
const COMMISSION_TIERS = [
  { upTo: 100_000, rate: 10, label: "Jusqu'à" },
  { upTo: 500_000, rate: 12, label: "Jusqu'à" },
  { upTo: 1_000_000, rate: 15, label: "Jusqu'à" },
  { upTo: Infinity, rate: 20, label: "Au-delà de" },
] as const;

export function commissionFor(amountFcfa: number) {
  const tier = COMMISSION_TIERS.find((t) => amountFcfa <= t.upTo) ?? COMMISSION_TIERS[COMMISSION_TIERS.length - 1];
  return { rate: tier.rate, amount: Math.round((amountFcfa * tier.rate) / 100) };
}

const PARTNER_TYPES = [
  {
    title: "Apporteur d'affaires",
    text: "Recommandez des PME, écoles ou commerces qui ont besoin de se digitaliser.",
    reward: "10 à 20 % de commission",
    Icon: TrendingUp,
  },
  {
    title: "Ambassadeur",
    text: "Représentez SEN AURA TECH dans votre région, université ou réseau.",
    reward: "Commissions sur recommandations",
    Icon: Globe,
  },
  {
    title: "Créateur de contenu",
    text: "Vidéos, tutoriels et démonstrations de nos solutions.",
    reward: "Rémunération par contenu",
    Icon: Share2,
  },
  {
    title: "Commercial partenaire",
    text: "Prospectez, participez aux rendez-vous et concluez les contrats.",
    reward: "Commissions + prime d'objectif",
    Icon: Target,
  },
  {
    title: "Expert partenaire",
    text: "UI/UX, cybersécurité, IA, IoT : intervenez sur nos missions.",
    reward: "Honoraires par projet",
    Icon: Cpu,
  },
];

interface PartnersProgrammeProps {
  onRegister: () => void;
  onSubmitProject: () => void;
}

/** Programme partenaires : profils, simulateur et barème des commissions. */
export const PartnersProgramme: React.FC<PartnersProgrammeProps> = ({ onRegister, onSubmitProject }) => {
  const [amount, setAmount] = useState(500_000);
  const commission = commissionFor(amount);

  return (
    <section aria-labelledby="eco-programme" className="space-y-8">
      <SectionHeading
        align="left"
        title={<span id="eco-programme">Programme partenaires</span>}
        subtitle="Apportez des projets, créez du contenu ou intervenez sur nos missions, et soyez rémunéré au résultat par Wave ou Orange Money."
        action={
          <span className="hidden shrink-0 sm:block">
            <Button variant="secondary" icon={<UserPlus className="h-4 w-4" />} onClick={onRegister}>
              Devenir partenaire
            </Button>
          </span>
        }
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {PARTNER_TYPES.map(({ title, text, reward, Icon }) => (
          <li key={title} className={`${cardClass} flex flex-col p-5`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold-50 text-gold-600">
              <Icon className="h-5 w-5" />
            </span>
            <p className="mt-4 text-[15px] font-bold text-navy-900">{title}</p>
            <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink-600">{text}</p>
            <p className="mt-4 border-t border-ink-100 pt-3 text-[12.5px] font-semibold text-gold-700">{reward}</p>
          </li>
        ))}
      </ul>

      <div className="sm:hidden">
        <Button variant="secondary" fullWidth icon={<UserPlus className="h-4 w-4" />} onClick={onRegister}>
          Devenir partenaire
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card padding="lg">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-gold-600" aria-hidden="true" /> Simulez votre commission
              </span>
            }
          />
          <label
            htmlFor="eco-amount"
            className="flex items-baseline justify-between gap-3 text-[13.5px] font-semibold text-navy-900"
          >
            Montant du projet signé
            <PriceDisplay amountFcfa={amount} className="text-[16px]" />
          </label>
          <input
            id="eco-amount"
            type="range"
            min={50_000}
            max={5_000_000}
            step={50_000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-3 w-full accent-gold-500"
          />
          <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-ink-50 p-4">
            <div>
              <p className="text-[12.5px] text-ink-600">Taux appliqué</p>
              <p className="text-[18px] font-extrabold text-navy-900 sm:text-[22px]">{commission.rate} %</p>
            </div>
            <div className="text-right">
              <p className="text-[12.5px] text-ink-600">Votre commission</p>
              <PriceDisplay amountFcfa={commission.amount} className="text-[18px] sm:text-[22px]" />
            </div>
          </div>
          <Button
            variant="primary"
            fullWidth
            className="mt-5"
            icon={<Send className="h-4 w-4" />}
            onClick={onSubmitProject}
          >
            Soumettre un projet client
          </Button>
        </Card>

        <Card padding="lg">
          <CardHeader title="Barème des commissions" />
          <p className="-mt-2 text-[13.5px] text-ink-600">
            Versées dès l'encaissement du premier acompte du client, sur votre compte mobile money.
          </p>
          <ul className="mt-4 divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100">
            <li className="flex items-center justify-between bg-ink-50 px-4 py-2.5 text-[12.5px] font-semibold text-ink-600">
              <span>Montant du projet</span>
              <span>Commission</span>
            </li>
            {COMMISSION_TIERS.map((t, i) => {
              const bound = t.upTo === Infinity ? COMMISSION_TIERS[i - 1].upTo : t.upTo;
              return (
                <li key={t.rate} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                  <span className="text-navy-900">
                    {t.label} <PriceDisplay amountFcfa={bound} className="font-semibold" />
                  </span>
                  <span className="font-extrabold text-gold-700">{t.rate} %</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[12.5px] leading-relaxed text-ink-600">
            Chaque projet reçoit un numéro de suivi et un contrat d'apporteur simplifié.
          </p>
        </Card>
      </div>
    </section>
  );
};
