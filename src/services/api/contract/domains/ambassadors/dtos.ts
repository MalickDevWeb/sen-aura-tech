/** Contrat API, domaine e (Ambassadeurs) : formes des réponses (DTO). */

/** Statut d'une candidature / d'un ambassadeur. SUSPENDU = matricule désactivé (carte et QR refusés à la vérification). */
export type AmbassadorApplicationStatus = "EN_ATTENTE" | "VALIDE" | "REFUSE" | "COMPLEMENT_DEMANDE" | "SUSPENDU";

/** Fiche de l'ambassadeur connecté (GET /api/ambassadors/me). */
export interface AmbassadorMeDTO {
  applicationId: string;
  ambassadorCode: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  photoUrl: string | null;
  tier: string | null;
  commissionRatePercent: number | null;
  status: "VALIDE";
  validatedAt: string | null;
}

/** Carte publique de vérification : JAMAIS de téléphone ni d'email. */
export interface AmbassadorPublicCardDTO {
  matricule: string;
  fullName: string;
  initials: string;
  photoUrl: string | null;
  city: string;
  active: boolean;
  status: "ACTIF" | "INACTIF";
  /** Ambassadeur depuis (date de validation, ISO). */
  memberSince: string | null;
}

export interface AmbassadorCommissionSummaryDTO {
  /** Commissions acquises (validées, retrait demandé ou payées). */
  totalEarnedFCFA: number;
  /** Commissions en attente du paiement du client (projet signé, acompte non encaissé). */
  pendingFCFA: number;
  /** Retraits déjà versés (référence de transaction enregistrée). */
  paidFCFA: number;
  /** Retraits demandés, en attente de versement. */
  requestedFCFA: number;
  /** Solde que l'ambassadeur peut encore demander. */
  availableForWithdrawalFCFA: number;
}

export interface AmbassadorLeaderboardRowDTO {
  rank: number;
  code: string;
  name: string;
  city: string;
  prospectsCount: number;
  projectsCount: number;
  commissionsEarnedFCFA: number;
  badge: string;
}

export interface AmbassadorStatsDTO {
  totalAmbassadors: number;
  suspendedAmbassadors: number;
  pendingApplications: number;
  totalProspects: number;
  signedDeals: number;
  totalPipelineFCFA: number;
  totalCommissionsFCFA: number;
  totalPaidOutFCFA: number;
  pendingPayoutsCount: number;
  pendingPayoutsAmountFCFA: number;
}

/** Corps 409 d'une déclaration de prospect déjà enregistré (règle du premier déclarant). */
export interface AmbassadorProspectConflictDTO {
  conflict: true;
  existingProspectCode: string;
  registeredAt: string;
  /** "Vous-même" | "Un autre ambassadeur du réseau" (l'admin reçoit le nom). */
  registeredByAmbassador: string;
}
