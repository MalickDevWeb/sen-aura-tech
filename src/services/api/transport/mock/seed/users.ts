/** Données de démo : comptes et profils métier. */
import { formatPhone, hashPin, type MockProfileRow, type MockUser } from "../db";
import { TEST_ACCOUNTS } from "../test-accounts";
import { ID, daysAgo, inDays } from "./helpers";

export function seedUsers(): MockUser[] {
  return TEST_ACCOUNTS.map((a, i) => {
    const isPro = ["PROFESSIONAL", "VENDEUR", "FORMATEUR"].includes(a.role);
    const pending = a.group === "attente";
    return {
      id: a.id,
      phone: formatPhone(a.phone),
      cleanPhone: a.phone,
      email: a.email,
      fullName: a.fullName,
      role: a.role,
      region: a.region,
      pinHash: hashPin(a.pin),
      status: "ACTIVE",
      proStatus: isPro ? (pending ? "EN_ATTENTE" : "ACTIF_ABONNE") : undefined,
      proApproved: isPro ? !pending : undefined,
      failedAttempts: 0,
      lockedUntil: null,
      isTestAccount: true,
      createdAt: daysAgo(120 - i * 7),
    };
  });
}

function activeProfile(
  userId: string,
  type: MockProfileRow["profile_type"],
  fields: Partial<MockProfileRow>,
  plan: { id: string; name: string; price: number; cycle?: string },
  createdDaysAgo: number,
): MockProfileRow {
  const id = `profile-${userId}-${type}`;
  return {
    id,
    user_id: userId,
    profile_type: type,
    status: "ACTIVE",
    display_name: null,
    company_name: null,
    academy_name: null,
    profession: null,
    bio: null,
    region: null,
    address: null,
    created_at: daysAgo(createdDaysAgo),
    ...fields,
    subscriptions: [
      {
        id: `sub-${userId}-${type}`,
        user_profile_id: id,
        plan_id: plan.id,
        plan_name: plan.name,
        billing_cycle: plan.cycle || "MONTHLY",
        price_fcfa: plan.price,
        payment_method: plan.price ? "WAVE" : "FREE",
        status: "ACTIVE",
        expires_at: inDays(25),
        features: [],
        created_at: daysAgo(createdDaysAgo),
      },
    ],
  };
}

function pendingProfile(
  userId: string,
  type: MockProfileRow["profile_type"],
  fields: Partial<MockProfileRow>,
  plan: { id: string; name: string; price: number },
  createdDaysAgo: number,
): MockProfileRow {
  const row = activeProfile(userId, type, fields, plan, createdDaysAgo);
  return {
    ...row,
    status: "PENDING",
    subscriptions: row.subscriptions.map((sub) => ({ ...sub, status: "PENDING_PAYMENT" as const, expires_at: null })),
  };
}

export function seedProfiles(): MockProfileRow[] {
  return [
    pendingProfile(
      ID.vendorPending,
      "VENDEUR",
      {
        display_name: "Rokhaya Sène",
        company_name: "Sène Mode & Tech",
        bio: "Accessoires téléphonie et petite électronique.",
        region: "Ziguinchor",
        address: "Boucotte, Ziguinchor",
      },
      { id: "vendeur-pro", name: "Boutique Pro", price: 14900 },
      2,
    ),
    activeProfile(
      ID.pro,
      "PROFESSIONAL",
      {
        display_name: "Moussa Diop Électricité",
        profession: "Électricité",
        bio: "Électricien bâtiment et industriel, 12 ans d'expérience, installations conformes NS 01-001.",
        region: "Dakar",
        address: "Grand Yoff, Dakar",
      },
      { id: "pro-standard", name: "Pro Standard", price: 9900 },
      100,
    ),
    activeProfile(
      ID.vendor1,
      "VENDEUR",
      {
        display_name: "Fatou Sall",
        company_name: "Sall Tech Store",
        bio: "Matériel informatique et téléphonie neufs, garantie 12 mois.",
        region: "Dakar",
        address: "Avenue Lamine Guèye, Plateau, Dakar",
      },
      { id: "vendeur-pro", name: "Boutique Pro", price: 14900 },
      95,
    ),
    activeProfile(
      ID.vendor2,
      "VENDEUR",
      {
        display_name: "Ibrahima Fall",
        company_name: "Fall Énergie Solaire",
        bio: "Kits solaires, onduleurs et vidéosurveillance pour particuliers et PME.",
        region: "Thiès",
        address: "Route de Dakar, Thiès",
      },
      { id: "vendeur-pro", name: "Boutique Pro", price: 14900 },
      90,
    ),
    activeProfile(
      ID.trainer1,
      "FORMATEUR",
      {
        display_name: "Aminata Sy",
        academy_name: "Aminata Sy Academy",
        bio: "Ingénieure logiciel, formatrice React et Python.",
        region: "Dakar",
      },
      { id: "formateur-standard", name: "Formateur Standard", price: 9900 },
      85,
    ),
    activeProfile(
      ID.trainer2,
      "FORMATEUR",
      {
        display_name: "Cheikh Ba",
        academy_name: "Ba Réseaux & Sécurité",
        bio: "Expert réseaux et cybersécurité, certifié CCNA et ISO 27001.",
        region: "Saint-Louis",
      },
      { id: "formateur-standard", name: "Formateur Standard", price: 9900 },
      80,
    ),
    activeProfile(
      ID.ambassador,
      "AMBASSADOR",
      { display_name: "Ousmane Gueye", profession: "Commercial terrain", region: "Thiès" },
      { id: "ambassadeur-gratuit", name: "Réseau Ambassadeur", price: 0, cycle: "FREE" },
      70,
    ),
    {
      ...activeProfile(
        ID.proPending,
        "PROFESSIONAL",
        { display_name: "Lamine Faye", profession: "Climatisation", region: "Kaolack" },
        { id: "pending", name: "En attente de validation", price: 0 },
        3,
      ),
      status: "PENDING",
      subscriptions: [
        {
          id: `sub-${ID.proPending}-PROFESSIONAL`,
          user_profile_id: `profile-${ID.proPending}-PROFESSIONAL`,
          plan_id: "pending",
          plan_name: "En attente de validation",
          billing_cycle: "MONTHLY",
          price_fcfa: 0,
          status: "PENDING_PAYMENT",
          features: [],
          created_at: daysAgo(3),
        },
      ],
    },
  ];
}
