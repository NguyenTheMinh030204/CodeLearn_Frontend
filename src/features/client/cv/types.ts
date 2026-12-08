export type CvTemplateId =
  | 'jake-classic'
  | 'stackoverflow-tech'
  | 'even-modern'
  | 'caffeine-sidebar';

export type CvTemplateCategory = 'Classic' | 'Technical' | 'Modern' | 'Two-Column';

export interface CvPersonalInfo {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  github: string;
  website: string;
  photoUrl: string | null;
}

export interface CvEducationItem {
  id: string;
  school: string;
  degree: string;
  period: string;
  gpa: string;
}

export interface CvExperienceItem {
  id: string;
  company: string;
  position: string;
  period: string;
  location: string;
  description: string;
}

export interface CvProjectItem {
  id: string;
  name: string;
  role: string;
  period: string;
  techStack: string;
  githubUrl: string;
  description: string;
}

export interface CvSkillGroup {
  id: string;
  category: string;
  items: string;
}

export interface CvCertificateItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface CvLanguageItem {
  id: string;
  language: string;
  proficiency: string;
}

export interface CvDocumentData {
  personal: CvPersonalInfo;
  summary: string;
  education: CvEducationItem[];
  experience: CvExperienceItem[];
  projects: CvProjectItem[];
  skills: CvSkillGroup[];
  certificates: CvCertificateItem[];
  languages: CvLanguageItem[];
}

export interface CvThemeColors {
  primaryColor: string;
  textColor: string;
  secondaryTextColor: string;
  pageBackground: string;
  sectionBackground: string;
}

export interface CvTemplateProps {
  data: CvDocumentData;
  theme: CvThemeColors;
}

export function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function splitCommaItems(text: string): string[] {
  return text
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function cleanUrlDisplay(url: string): string {
  return url.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
}
