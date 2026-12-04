import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedDatabase } from '../data/seed';
import {
  adminMemberSchema,
  assetInputSchema,
  contactEnquirySchema,
  projectInputSchema,
  slugify,
  studioProfileSettingsSchema,
} from '../lib/validation';
import {
  buildAssetDownloadPackage,
  filterAndSortAssets,
  filterAndSortProjects,
  filterPublishedArticles,
  stripUndefined,
} from './studioRepository';

test('seed catalog initializes Ryt_Nao production profile and collections', () => {
  const seed = createSeedDatabase();
  assert.equal(seed.siteSettings.brandName, 'Ryt_Nao®');
  assert.equal(seed.siteSettings.studioEmail, 'noahanao0010@gmail.com');
  assert.equal(seed.siteSettings.studioPhone, '+91 7086632286');
  assert.equal(seed.departments.length, 8);
  assert.ok(seed.projects.length >= 8);
  assert.ok(seed.assets.length >= 4);
  assert.ok(seed.articles.length >= 3);
  assert.ok(seed.books.length >= 2);
});

test('filterAndSortProjects filters by department, status, search query, and sort order', () => {
  const all = createSeedDatabase().projects;

  const published3d = filterAndSortProjects(all, {
    departmentId: '3d',
    status: 'published',
  });
  assert.equal(published3d.length, 1);
  assert.equal(published3d[0].slug, 'obsidian-refraction-study');

  const withDrafts = filterAndSortProjects(all, {
    departmentId: '3d',
    status: 'all',
  });
  assert.equal(withDrafts.length, 2);

  const searchMatches = filterAndSortProjects(all, {
    search: 'causeway',
    status: 'published',
  });
  assert.equal(searchMatches.length, 1);
  assert.equal(searchMatches[0].departmentId, 'games');
});

test('filterAndSortAssets and filterPublishedArticles return expected subsets', () => {
  const seed = createSeedDatabase();

  const models = filterAndSortAssets(seed.assets, { category: '3D Models' });
  assert.ok(models.length >= 1);
  assert.ok(models.every((a) => a.category === '3D Models'));

  const publishedOnly = filterPublishedArticles(seed.articles, false);
  assert.ok(publishedOnly.every((a) => a.status === 'published'));
});

test('stripUndefined recursively removes undefined keys for Firestore payloads', () => {
  const cleaned = stripUndefined({
    title: 'Obsidian',
    liveDemoUrl: undefined,
    nested: { a: 1, b: undefined },
    items: [{ id: '1', opt: undefined }],
  });

  assert.equal('liveDemoUrl' in cleaned, false);
  assert.equal('b' in cleaned.nested, false);
  assert.equal('opt' in cleaned.items[0], false);
  assert.equal(cleaned.nested.a, 1);
});

test('buildAssetDownloadPackage builds SVG vector deliverables and JSON studio specs', () => {
  const seed = createSeedDatabase();
  const svgAsset = seed.assets.find((a) => a.fileType.toUpperCase().includes('SVG'));
  assert.ok(svgAsset);
  const svgPkg = buildAssetDownloadPackage(svgAsset);
  assert.match(svgPkg.filename, /\.svg$/);
  assert.match(svgPkg.content, /<svg/);

  const nonSvgAsset = seed.assets.find((a) => !a.fileType.toUpperCase().includes('SVG'));
  assert.ok(nonSvgAsset);
  const jsonPkg = buildAssetDownloadPackage(nonSvgAsset);
  assert.match(jsonPkg.filename, /-spec\.json$/);
  const parsed = JSON.parse(jsonPkg.content) as { title: string; studio: string };
  assert.equal(parsed.title, nonSvgAsset.title);
  assert.match(parsed.studio, /Ryt_Nao/);
});

test('validation schemas enforce contact enquiries, assets, studio settings, and admin delegation', () => {
  const badEnquiry = contactEnquirySchema.safeParse({
    name: 'A',
    email: 'invalid-email',
    projectType: '',
    message: 'too short',
    consent: false,
  });
  assert.equal(badEnquiry.success, false);

  const validEnquiry = contactEnquirySchema.safeParse({
    name: 'Jordan Lee',
    email: 'jordan@studio-client.com',
    phone: '+91 7086632286',
    company: 'Atelier North',
    projectType: '3D Models',
    budgetRange: '$10k – $25k',
    message: 'Commissioning an interactive 3D exhibition platform for our architectural retrospective.',
    consent: true,
  });
  assert.equal(validEnquiry.success, true);

  const validAsset = assetInputSchema.safeParse({
    title: 'Orbital Glass Kit',
    category: '3D Models',
    fileType: 'GLB',
    dimensions: '14,000 tris',
    fileSize: '2.4 MB',
    compatibility: 'Three.js, Blender',
    version: 'v1.2',
    license: 'Ryt_Nao Commercial License',
    downloadStatus: 'available',
    description: 'Clean real-time glass shader and geometry kit ready for WebGL scenes.',
  });
  assert.equal(validAsset.success, true);

  const validProfile = studioProfileSettingsSchema.safeParse({
    brandName: 'Ryt_Nao®',
    tagline: 'BEYOND DIGITAL. INTO CREATION.',
    positioning: 'Independent Creative Technology Studio',
    studioEmail: 'noahanao0010@gmail.com',
    studioPhone: '+91 7086632286',
    studioLocation: 'India · Remote Worldwide',
    contactAvailability: 'Open for Commissions',
    aboutIntro: 'Ryt_Nao is an independent creative technology studio crafting digital products.',
    aboutPhilosophy: 'Every surface is engineered with clarity and tactile depth.',
    aboutApproach: 'From spatial prototyping through tested production launches.',
  });
  assert.equal(validProfile.success, true);

  const badAdmin = adminMemberSchema.safeParse({
    uid: 'bad uid!',
    email: 'not-email',
    displayName: 'A',
    role: 'Studio Admin',
  });
  assert.equal(badAdmin.success, false);
});

test('project schema and slugify helper enforce clean URL slugs', () => {
  assert.equal(slugify('Ryt_Nao® Spatial Study #04!'), 'rytnao-spatial-study-04');
  const parsed = projectInputSchema.safeParse({
    title: 'Valid Project',
    slug: 'INVALID SLUG!',
    summary: 'Summary is long enough here.',
    description: 'Description is well over thirty characters long for validation.',
    process: 'Process notes are sufficiently detailed.',
    departmentId: '3d',
    projectType: '3D Study',
    role: 'Lead Engineer',
    thumbnail: 'preset',
    heroMedia: 'preset',
    tools: ['Three.js'],
    tags: [],
    featured: false,
    status: 'draft',
    lifecycleStage: 'concept',
    seoTitle: 'SEO Title',
    seoDescription: 'SEO Description long enough.',
  });
  assert.equal(parsed.success, false);
});
