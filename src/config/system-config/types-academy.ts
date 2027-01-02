export interface BootcampItem {
  id: string;
  title: string;
  duration: string;
  tag: string;
  level?: string;
  desc: string;
  modules?: string[];
  imageUrl?: string;
  directRegistration?: boolean;
  externalUrl?: string;
  whatsappUrl?: string;
  whatsappGroupUrl?: string;
  active?: boolean;
}

export interface BootcampsSectionConfig {
  title: string;
  subtitle: string;
  perks: string[];
  items: BootcampItem[];
}

export interface AcademyCourseWhatsAppGroup {
  id: string;
  courseId: string;
  courseTitle: string;
  whatsappGroupUrl: string;
}
