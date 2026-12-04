export type PublishStatus = 'draft' | 'published';

export type LifecycleStage =
  | 'concept'
  | 'in_development'
  | 'prototype'
  | 'review'
  | 'completed'
  | 'archived';

export type DepartmentId =
  | 'web'
  | 'apps'
  | 'games'
  | 'digital-art'
  | '3d'
  | 'ar'
  | 'books'
  | 'ai';

export type MediaVisualKind =
  | 'image'
  | 'geometric_prism'
  | 'wireframe_grid'
  | 'waveform_field'
  | 'orbital_rings'
  | 'ar_reticle'
  | 'editorial_folio'
  | 'neural_lattice';

export interface ProjectGalleryItem {
  id: string;
  caption: string;
  imageUrl?: string;
  visualKind: MediaVisualKind;
  aspect: '16:9' | '4:3' | '3:4';
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  process: string;
  departmentId: DepartmentId;
  projectType: string;
  tools: string[];
  tags: string[];
  role: string;
  timeline?: string;
  thumbnail: string;
  heroMedia: string;
  visualKind: MediaVisualKind;
  gallery: ProjectGalleryItem[];
  featured: boolean;
  status: PublishStatus;
  lifecycleStage: LifecycleStage;
  liveDemoUrl?: string;
  sourceUrl?: string;
  seoTitle: string;
  seoDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: DepartmentId;
  slug: DepartmentId;
  route: string;
  number: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  artworkDirection: string;
  visualKind: MediaVisualKind;
  accentHex: string;
  tools: string[];
  visible: boolean;
  updatedAt?: string;
}

export type AssetCategory =
  | '2D Graphics'
  | 'Textures'
  | 'Icons'
  | '3D Models'
  | 'Templates'
  | 'AR Resources'
  | 'Fonts'
  | 'Project Files';

export type AssetDownloadStatus =
  | 'available'
  | 'license_required'
  | 'internal_only';

export interface DigitalAsset {
  id: string;
  title: string;
  category: AssetCategory;
  fileType: string;
  dimensions: string;
  fileSize: string;
  compatibility: string;
  version: string;
  license: string;
  downloadStatus: AssetDownloadStatus;
  downloadUrl?: string;
  description: string;
  previewImage?: string;
  visualKind: MediaVisualKind;
  createdAt: string;
  updatedAt: string;
}

export type ArticleBlock =
  | { type: 'heading'; id: string; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'code'; language: string; filename?: string; code: string }
  | {
      type: 'diagram';
      title: string;
      caption: string;
      diagramKey: 'architecture' | 'render_budget' | 'pipeline';
    };

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: 'Architecture' | 'Creative Coding' | '3D & Shaders' | 'Studio Notes';
  author: string;
  publishedAt: string;
  readingTime: string;
  coverImage?: string;
  visualKind: MediaVisualKind;
  featured: boolean;
  status: PublishStatus;
  blocks: ArticleBlock[];
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export interface Book {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: 'Technical Monograph' | 'Design System' | 'Research';
  edition: string;
  pageCount: number;
  format: string;
  coverImage?: string;
  visualKind: MediaVisualKind;
  summary: string;
  sampleExcerpt: string;
  status: PublishStatus;
  publishedAt: string;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export type ExperimentInteractiveKind =
  | 'harmonic_field'
  | 'particle_constellation'
  | 'kinetic_type'
  | 'shader_lattice';

export interface Experiment {
  id: string;
  slug: string;
  title: string;
  category: 'Generative Art' | 'Particles' | 'Interactive Typography' | 'WebGL / Spatial';
  summary: string;
  description: string;
  engine: string;
  supportedDevices: string;
  interactiveKind: ExperimentInteractiveKind;
  featured: boolean;
  status: PublishStatus;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  scope: 'project' | 'asset' | 'publication';
  description: string;
  createdAt: string;
}

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  projectType: string;
  budgetRange?: string;
  message: string;
  consent: boolean;
  status: 'new' | 'reviewed' | 'archived';
  createdAt: string;
  updatedAt?: string;
}

export type PaymentStatus = 'awaiting_settlement' | 'settled' | 'rejected' | 'refunded';

export interface PaymentRecord {
  id: string;
  receiptId: string;
  payerName: string;
  payerEmail: string;
  projectRef?: string;
  purpose: string;
  region: 'india' | 'global' | 'digital_web3';
  railId:
    | 'upi_qr_intent'
    | 'india_cards'
    | 'india_netbanking_imps'
    | 'india_wallets_cbdc'
    | 'global_cards'
    | 'global_wallets'
    | 'global_wire'
    | 'crypto_onchain'
    | 'nft_settlement'
    | 'digital_voucher_virtual';
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  baseAmountMajor: number;
  totalPayableMajor: number;
  inrEquivalentMajor: number;
  maskedProofRef: string;
  gatewayMode: 'razorpay_live' | 'stripe_live' | 'verified_sandbox';
  gatewayOrderId?: string;
  serverSignature: string;
  receiptHmac: string;
  status: PaymentStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUser {
  id: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'Studio Director' | 'Studio Admin';
  authMode: 'firebase_google';
  emailVerified: boolean;
  lastActiveAt: string;
}

export interface AdminMember {
  uid: string;
  email: string;
  displayName: string;
  role: 'Studio Director' | 'Studio Admin';
  addedByUid: string;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  positioning: string;
  heroHeadline: string;
  heroSupportingCopy: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  heroArtworkMode: 'interactive_3d' | 'static_poster';
  featuredProjectIds: string[];
  visibleDepartmentIds: DepartmentId[];
  journalPreviewCount: number;
  contactAvailability: string;
  studioEmail: string;
  studioPhone: string;
  whatsappChannelUrl?: string;
  studioLocation?: string;
  aboutIntro: string;
  aboutPhilosophy: string;
  aboutApproach: string;
  updatedAt?: string;
  updatedByUid?: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entityType:
    | 'project'
    | 'asset'
    | 'article'
    | 'book'
    | 'category'
    | 'settings'
    | 'enquiry'
    | 'payment'
    | 'session'
    | 'admin';
  entityTitle: string;
  actor: string;
  actorUid?: string;
  timestamp: string;
}

export interface StudioDatabase {
  projects: Project[];
  departments: Department[];
  assets: DigitalAsset[];
  articles: Article[];
  books: Book[];
  experiments: Experiment[];
  categories: Category[];
  enquiries: ContactEnquiry[];
  payments: PaymentRecord[];
  siteSettings: SiteSettings;
  activityLogs: ActivityLog[];
  admins: AdminMember[];
}
