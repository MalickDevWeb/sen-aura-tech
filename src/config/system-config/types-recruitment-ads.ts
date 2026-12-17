export interface RecruitmentSponsorAdItem {
  id: string;
  enabled: boolean;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaUrl?: string;
  imageUrl?: string;
}

export interface RecruitmentAdsConfig {
  cvServiceEnabled: boolean;
  cvServiceBadge: string;
  cvServiceTitle: string;
  cvServiceSubtitle: string;
  cvServicePriceLabel: string;
  cvServiceCtaLabel: string;
  cvServiceWhatsappMessage: string;
  sponsorsEnabled: boolean;
  sponsors: RecruitmentSponsorAdItem[];
}
