export interface BootcampItem {
  id: string;
  title: string;
  duration: string;
  tag: string;
  desc: string;
  imageUrl?: string;
  active?: boolean;
}

export interface BootcampsSectionConfig {
  title: string;
  subtitle: string;
  perks: string[];
  items: BootcampItem[];
}
