export type ExperienceIcon = "briefcase" | "graduation" | "laptop";

export interface ExperienceEntry {
  role: string;
  company?: string;
  location?: string;
  period: string;
  description?: string[];
  stack?: string[];
  icon?: ExperienceIcon;
}
