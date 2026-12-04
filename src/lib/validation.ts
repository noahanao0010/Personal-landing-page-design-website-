import { z } from 'zod';

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const contactEnquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(100, 'Name must be 100 characters or fewer.'),
  email: z
    .string()
    .trim()
    .email('Please provide a valid email address.'),
  projectType: z
    .string()
    .trim()
    .min(2, 'Please select a project discipline.'),
  budgetRange: z.string().trim().optional().default(''),
  message: z
    .string()
    .trim()
    .min(20, 'Please include a brief project overview (at least 20 characters).')
    .max(2000, 'Message must be 2000 characters or fewer.'),
  consent: z
    .boolean()
    .refine(
      (val) => val === true,
      'Please confirm you understand this is a local demonstration submission.',
    ),
});

export const projectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Project title must be at least 3 characters.')
    .max(120, 'Project title must be 120 characters or fewer.'),
  slug: z
    .string()
    .trim()
    .regex(slugPattern, 'Slug must use lowercase letters, numbers, and hyphens only.'),
  summary: z
    .string()
    .trim()
    .min(12, 'Summary must be at least 12 characters.')
    .max(240, 'Summary must be 240 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(30, 'Project description must be at least 30 characters.'),
  process: z
    .string()
    .trim()
    .min(15, 'Process notes must be at least 15 characters.'),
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
  projectType: z.string().trim().min(2, 'Project type is required.'),
  role: z.string().trim().min(2, 'Role is required.'),
  timeline: z.string().trim().optional().default(''),
  thumbnail: z.string().trim().min(1, 'Thumbnail path or visual preset is required.'),
  heroMedia: z.string().trim().min(1, 'Hero media path or visual preset is required.'),
  tools: z.array(z.string().trim().min(1)).min(1, 'Specify at least one tool or technology.'),
  tags: z.array(z.string().trim().min(1)).default([]),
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
  seoTitle: z.string().trim().min(3, 'SEO title must be at least 3 characters.'),
  seoDescription: z
    .string()
    .trim()
    .min(12, 'SEO description must be at least 12 characters.'),
});

export const assetInputSchema = z.object({
  title: z.string().trim().min(3, 'Asset title must be at least 3 characters.'),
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
  fileType: z.string().trim().min(2, 'File format is required (e.g. GLB, PNG, FIG).'),
  dimensions: z.string().trim().min(2, 'Dimensions or polycount spec is required.'),
  fileSize: z.string().trim().min(2, 'File size estimate is required.'),
  compatibility: z.string().trim().min(2, 'Compatibility info is required.'),
  version: z.string().trim().min(2, 'Version is required (e.g. v1.0).'),
  license: z.string().trim().min(2, 'License string is required.'),
  downloadStatus: z.enum([
    'demo_preview_only',
    'license_verification_required',
    'restricted_internal',
  ]),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.'),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters.').max(60),
  slug: z
    .string()
    .trim()
    .regex(slugPattern, 'Slug must use lowercase letters, numbers, and hyphens.'),
  scope: z.enum(['project', 'asset', 'publication']),
  description: z.string().trim().min(6, 'Description must be at least 6 characters.'),
});

export const articleInputSchema = z.object({
  title: z.string().trim().min(4, 'Article title must be at least 4 characters.'),
  subtitle: z.string().trim().min(8, 'Subtitle must be at least 8 characters.'),
  slug: z.string().trim().regex(slugPattern, 'Invalid slug format.'),
  category: z.enum(['Architecture', 'Creative Coding', '3D & Shaders', 'Studio Notes']),
  author: z.string().trim().min(2, 'Author is required.'),
  readingTime: z.string().trim().min(3, 'Reading time is required (e.g. 6 min read).'),
  publishedAt: z.string().trim().min(4, 'Publication date is required.'),
  status: z.enum(['draft', 'published']),
  featured: z.boolean().default(false),
  bodyText: z.string().trim().min(25, 'Article body must be at least 25 characters.'),
  seoTitle: z.string().trim().min(3, 'SEO title is required.'),
  seoDescription: z.string().trim().min(10, 'SEO description is required.'),
});

export const bookInputSchema = z.object({
  title: z.string().trim().min(3, 'Book title must be at least 3 characters.'),
  subtitle: z.string().trim().min(6, 'Subtitle must be at least 6 characters.'),
  slug: z.string().trim().regex(slugPattern, 'Invalid slug format.'),
  category: z.enum(['Technical Monograph', 'Design System', 'Research']),
  edition: z.string().trim().min(2, 'Edition is required.'),
  pageCount: z.number().int().min(4, 'Page count must be at least 4.'),
  format: z.string().trim().min(2, 'Format is required.'),
  summary: z.string().trim().min(15, 'Summary must be at least 15 characters.'),
  sampleExcerpt: z.string().trim().min(20, 'Sample excerpt must be at least 20 characters.'),
  status: z.enum(['draft', 'published']),
  publishedAt: z.string().trim().min(4, 'Publication date is required.'),
  seoTitle: z.string().trim().min(3, 'SEO title is required.'),
  seoDescription: z.string().trim().min(10, 'SEO description is required.'),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid studio operator email.'),
  passphrase: z
    .string()
    .trim()
    .min(4, 'Enter the demo access key shown in the Demo Access notice (min 4 characters).'),
});

export const homepageSettingsSchema = z.object({
  heroHeadline: z.string().trim().min(4, 'Hero headline cannot be empty.'),
  heroSupportingCopy: z.string().trim().min(12, 'Supporting copy must be at least 12 characters.'),
  primaryCtaLabel: z.string().trim().min(2, 'Primary CTA label is required.'),
  secondaryCtaLabel: z.string().trim().min(2, 'Secondary CTA label is required.'),
  heroArtworkMode: z.enum(['interactive_3d', 'static_poster']),
  featuredProjectIds: z.array(z.string()).min(1, 'Select at least 1 featured project.'),
  visibleDepartmentIds: z
    .array(z.enum(['web', 'apps', 'games', 'digital-art', '3d', 'ar', 'books', 'ai']))
    .min(1, 'Keep at least 1 visible department.'),
  journalPreviewCount: z.number().int().min(1).max(6),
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
