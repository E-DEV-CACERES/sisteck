export type BrandTone = 'profesional' | 'amigable' | 'tecnico' | 'inspirador';

export interface BrandConfig {
  companyName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl?: string;
  tone: BrandTone;
  voiceGuidelines: string;
}
