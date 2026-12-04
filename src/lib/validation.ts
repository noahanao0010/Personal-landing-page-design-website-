import { z } from 'zod';

export const BLUEPRINT_LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 100,
  EMAIL_MAX: 160,
  PHONE_MAX: 40,
  COMPANY_MAX: 120,
  PROJECT_TYPE_MAX: 80,
  BUDGET_MAX: 80,
  MESSAGE_MIN: 20,
  MESSAGE_MAX: 2000,
  TITLE_MAX: 120,
  ASSET_TITLE_MAX: 140,
  ARTICLE_TITLE_MAX: 160,
  SLUG_MAX: 160,
  SUMMARY_MAX: 260,
  DESCRIPTION_MAX: 8000,
  PROCESS_MAX: 4000,
  ROLE_MAX: 120,
  URL_MAX: 500,
  SEO_TITLE_MAX: 160,
  SEO_DESC_MAX: 320,
  CATEGORY_NAME_MAX: 60,
  CATEGORY_DESC_MAX: 400,
} as const;

export const idPattern = /^[a-zA-Z0-9_\-]+$/;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactEnquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(BLUEPRINT_LIMITS.NAME_MAX, `Name must be ${BLUEPRINT_LIMITS.NAME_MAX} characters or fewer.`),
  email: z
    .string()
    .trim()
    .min(5, 'Please provide a valid email address.')
    .max(BLUEPRINT_LIMITS.EMAIL_MAX, `Email must be ${BLUEPRINT_LIMITS.EMAIL_MAX} characters or fewer.`)
    .regex(emailPattern, 'Please provide a valid email address.'),
  phone: z
    .string()
    .trim()
    .max(BLUEPRINT_LIMITS.PHONE_MAX, `Phone must be ${BLUEPRINT_LIMITS.PHONE_MAX} characters or fewer.`)
    .optional()
    .default(''),
  company: z
    .string()
    .trim()
    .max(BLUEPRINT_LIMITS.COMPANY_MAX, `Organization must be ${BLUEPRINT_LIMITS.COMPANY_MAX} characters or fewer.`)
    .optional()
    .default(''),
  projectType: z
    .string()
    .trim()
    .min(2, 'Please select a project discipline.')
    .max(BLUEPRINT_LIMITS.PROJECT_TYPE_MAX),
  budgetRange: z.string().trim().max(BLUEPRINT_LIMITS.BUDGET_MAX).optional().default(''),
  message: z
    .string()
    .trim()
    .min(BLUEPRINT_LIMITS.MESSAGE_MIN, 'Please include a brief project overview (at least 20 characters).')
    .max(BLUEPRINT_LIMITS.MESSAGE_MAX, `Message must be ${BLUEPRINT_LIMITS.MESSAGE_MAX} characters or fewer.`),
  consent: z
    .boolean()
    .refine(
      (val) => val === true,
      'Please accept enquiry processing so our studio team can review and respond to your brief.',
    ),
});

export const projectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Project title must be at least 3 characters.')
    .max(BLUEPRINT_LIMITS.TITLE_MAX, `Project title must be ${BLUEPRINT_LIMITS.TITLE_MAX} characters or fewer.`),
  slug: z
    .string()
    .trim()
    .max(140)
    .regex(slugPattern, 'Slug must use lowercase letters, numbers, and hyphens only.'),
  summary: z
    .string()
    .trim()
    .min(12, 'Summary must be at least 12 characters.')
    .max(BLUEPRINT_LIMITS.SUMMARY_MAX, `Summary must be ${BLUEPRINT_LIMITS.SUMMARY_MAX} characters or fewer.`),
  description: z
    .string()
    .trim()
    .min(30, 'Project description must be at least 30 characters.')
    .max(BLUEPRINT_LIMITS.DESCRIPTION_MAX),
  process: z
    .string()
    .trim()
    .min(15, 'Process notes must be at least 15 characters.')
    .max(BLUEPRINT_LIMITS.PROCESS_MAX),
  departmentId: z.enum([
    'web',
    'apps',
    'games',
    'digital-art',
    '3d',
    'ar',
    'books',
    'ai',
  ]),
  projectType: z.string().trim().min(2, 'Project type is required.').max(80),
  role: z.string().trim().min(2, 'Role is required.').max(BLUEPRINT_LIMITS.ROLE_MAX),
  timeline: z.string().trim().max(100).optional().default(''),
  thumbnail: z.string().trim().max(BLUEPRINT_LIMITS.URL_MAX).default(''),
  heroMedia: z.string().trim().max(BLUEPRINT_LIMITS.URL_MAX).default(''),
  liveDemoUrl: z.string().trim().max(BLUEPRINT_LIMITS.URL_MAX).optional().default(''),
  sourceUrl: z.string().trim().max(BLUEPRINT_LIMITS.URL_MAX).optional().default(''),
  tools: z.array(z.string().trim().min(1).max(128)).min(1, 'Specify at least one tool or technology.').max(20),
  tags: z.array(z.string().trim().min(1).max(128)).max(20).default([]),
  featured: z.boolean().default(false),
  status: z.enum(['draft', 'published']),
  lifecycleStage: z.enum([
    'concept',
    'in_development',
    'prototype',
    'review',
    'completed',
    'archived',
  ]),
  seoTitle: z.string().trim().min(3, 'SEO title must be at least 3 characters.').max(BLUEPRINT_LIMITS.SEO_TITLE_MAX),
  seoDescription: z
    .string()
    .trim()
    .min(12, 'SEO description must be at least 12 characters.')
    .max(BLUEPRINT_LIMITS.SEO_DESC_MAX),
});

export const assetInputSchema = z.object({
  title: z.string().trim().min(3, 'Asset title must be at least 3 characters.').max(BLUEPRINT_LIMITS.ASSET_TITLE_MAX),
  category: z.enum([
    '2D Graphics',
    'Textures',
    'Icons',
    '3D Models',
    'Templates',
    'AR Resources',
    'Fonts',
    'Project Files',
  ]),
  fileType: z.string().trim().min(2, 'File format is required (e.g. GLB, PNG, SVG).').max(60),
  dimensions: z.string().trim().min(2, 'Dimensions or polycount spec is required.').max(100),
  fileSize: z.string().trim().min(2, 'File size estimate is required.').max(40),
  compatibility: z.string().trim().min(2, 'Compatibility info is required.').max(140),
  version: z.string().trim().min(2, 'Version is required (e.g. v1.0).').max(32),
  license: z.string().trim().min(2, 'License string is required.').max(140),
  downloadStatus: z.enum([
    'available',
    'license_required',
    'internal_only',
  ]),
  downloadUrl: z.string().trim().max(BLUEPRINT_LIMITS.URL_MAX).optional().default(''),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(1500),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters.').max(BLUEPRINT_LIMITS.CATEGORY_NAME_MAX),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(slugPattern, 'Slug must use lowercase letters, numbers, and hyphens.'),
  scope: z.enum(['project', 'asset', 'publication']),
  description: z.string().trim().min(6, 'Description must be at least 6 characters.').max(BLUEPRINT_LIMITS.CATEGORY_DESC_MAX),
});

export const articleInputSchema = z.object({
  title: z.string().trim().min(4, 'Article title must be at least 4 characters.').max(BLUEPRINT_LIMITS.ARTICLE_TITLE_MAX),
  subtitle: z.string().trim().min(8, 'Subtitle must be at least 8 characters.').max(320),
  slug: z.string().trim().max(BLUEPRINT_LIMITS.SLUG_MAX).regex(slugPattern, 'Invalid slug format.'),
  category: z.enum(['Architecture', 'Creative Coding', '3D & Shaders', 'Studio Notes']),
  author: z.string().trim().min(2, 'Author is required.').max(100),
  readingTime: z.string().trim().min(3, 'Reading time is required (e.g. 6 min read).').max(40),
  publishedAt: z.string().trim().min(4, 'Publication date is required.').max(64),
  status: z.enum(['draft', 'published']),
  featured: z.boolean().default(false),
  bodyText: z.string().trim().min(25, 'Article body must be at least 25 characters.'),
  seoTitle: z.string().trim().min(3, 'SEO title is required.').max(BLUEPRINT_LIMITS.SEO_TITLE_MAX),
  seoDescription: z.string().trim().min(10, 'SEO description is required.').max(BLUEPRINT_LIMITS.SEO_DESC_MAX),
});

export const bookInputSchema = z.object({
  title: z.string().trim().min(3, 'Book title must be at least 3 characters.').max(140),
  subtitle: z.string().trim().min(6, 'Subtitle must be at least 6 characters.').max(280),
  slug: z.string().trim().max(BLUEPRINT_LIMITS.SLUG_MAX).regex(slugPattern, 'Invalid slug format.'),
  category: z.enum(['Technical Monograph', 'Design System', 'Research']),
  edition: z.string().trim().min(2, 'Edition is required.').max(80),
  pageCount: z.number().int().min(4, 'Page count must be at least 4.').max(2000),
  format: z.string().trim().min(2, 'Format is required.').max(100),
  summary: z.string().trim().min(15, 'Summary must be at least 15 characters.').max(1000),
  sampleExcerpt: z.string().trim().min(20, 'Sample excerpt must be at least 20 characters.').max(3000),
  status: z.enum(['draft', 'published']),
  publishedAt: z.string().trim().min(4, 'Publication date is required.').max(64),
  seoTitle: z.string().trim().min(3, 'SEO title is required.').max(BLUEPRINT_LIMITS.SEO_TITLE_MAX),
  seoDescription: z.string().trim().min(10, 'SEO description is required.').max(BLUEPRINT_LIMITS.SEO_DESC_MAX),
});

export const adminMemberSchema = z.object({
  uid: z.string().trim().min(4, 'Enter the user Firebase Auth UID.').max(128).regex(idPattern, 'Invalid UID format.'),
  email: z.string().trim().max(160).regex(emailPattern, 'Enter a valid Google account email.'),
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters.').max(100),
  role: z.enum(['Studio Director', 'Studio Admin']),
});

export const homepageSettingsSchema = z.object({
  heroHeadline: z.string().trim().min(4, 'Hero headline cannot be empty.').max(140),
  heroSupportingCopy: z.string().trim().min(12, 'Supporting copy must be at least 12 characters.').max(500),
  primaryCtaLabel: z.string().trim().min(2, 'Primary CTA label is required.').max(40),
  secondaryCtaLabel: z.string().trim().min(2, 'Secondary CTA label is required.').max(40),
  heroArtworkMode: z.enum(['interactive_3d', 'static_poster']),
  featuredProjectIds: z.array(z.string().max(128)).min(1, 'Select at least 1 featured project.').max(10),
  visibleDepartmentIds: z
    .array(z.enum(['web', 'apps', 'games', 'digital-art', '3d', 'ar', 'books', 'ai']))
    .min(1, 'Keep at least 1 visible department.'),
  journalPreviewCount: z.number().int().min(1).max(6),
});

const officialWhatsAppUrlPattern =
  /^https:\/\/(?:chat\.whatsapp\.com|whatsapp\.com|www\.whatsapp\.com|wa\.me|api\.whatsapp\.com)\/.+$/i;

export const studioProfileSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(80),
  tagline: z.string().trim().min(2).max(140),
  positioning: z.string().trim().min(2).max(160),
  studioEmail: z.string().trim().max(160).regex(emailPattern, 'Enter a valid studio contact email.'),
  studioPhone: z.string().trim().min(7, 'Enter a valid studio phone number.').max(40),
  whatsappChannelUrl: z
    .string()
    .trim()
    .max(320, 'WhatsApp Group / Channel link must be 320 characters or fewer.')
    .refine(
      (val) => !val || officialWhatsAppUrlPattern.test(val),
      'Enter an official https:// WhatsApp Group, Channel, or wa.me invite URL.',
    )
    .optional()
    .default(''),
  studioLocation: z.string().trim().max(160).optional().default(''),
  contactAvailability: z.string().trim().min(2).max(160),
  aboutIntro: z.string().trim().min(10).max(800),
  aboutPhilosophy: z.string().trim().min(10).max(1200),
  aboutApproach: z.string().trim().min(10).max(1200),
});

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
