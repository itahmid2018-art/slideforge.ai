export type SubscriptionTier = 'free' | 'premium' | 'enterprise';

export interface Profile {
  id: string;
  username: string;
  email?: string;
  fullName: string;
  avatarUrl: string;
  subscriptionTier: SubscriptionTier;
  presentationsCount: number;
  imagesGenerated: number;
  createdAt: string;
  updatedAt: string;
}

export interface Presentation {
  id: string;
  userId: string;
  title: string;
  markdownContent: string;
  slideCount: number;
  templateId: string;
  isPublic: boolean;
  status: 'draft' | 'completed';
  metadata: {
    speakerNotes?: string[];
    [key: string]: any;
  };
  createdAt: string;
  updatedAt: string;
}

export interface GeneratedImage {
  id: string;
  userId: string;
  presentationId: string;
  prompt: string;
  provider: string;
  imageUrl: string;
  resolution: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  planTier: SubscriptionTier;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  createdAt: string;
}

export interface AnalyticsEvent {
  id: string;
  userId: string;
  eventType: string;
  eventData: any;
  createdAt: string;
}

export interface ThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  accentColor: string;
  bgGradient?: string;
  cardBg?: string;
}

export interface SlideTemplate {
  id: string;
  name: string;
  tier: SubscriptionTier;
  preview: string;
  theme: ThemeConfig;
}

export type SlideType = 'title' | 'content' | 'split' | 'code' | 'table' | 'image-left' | 'image-right' | 'quote';

export interface SlideParsed {
  id: string;
  type: SlideType;
  title: string;
  bullets: string[];
  content: string;
  code?: {
    language?: string;
    code: string;
  };
  table?: {
    headers: string[];
    rows: string[][];
  };
  imageUrl?: string;
  imagePrompt?: string;
  imageAlt?: string;
  imageCaption?: string;
  speakerNotes?: string;
}
