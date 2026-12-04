import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  StudioRepository,
  StorageAdapter,
  filterAndSortProjects,
} from './studioRepository';
import {
  contactEnquirySchema,
  projectInputSchema,
  slugify,
} from '../lib/validation';

class MockStorage implements StorageAdapter {
  private data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

test('recovers safely from malformed stored JSON by restoring seed data', () => {
  const storage = new MockStorage();
  storage.setItem(STORAGE_KEY, '{corrupted_json');
  const repo = new StudioRepository(storage);

  const db = repo.loadDatabase();
  assert.equal(db.departments.length, 8);
  assert.ok(db.projects.length >= 8);
  assert.equal(db.siteSettings.brandName, 'Ryt_Nao®');
});

test('filterAndSortProjects filters by department, status, search query, and sort order', () => {
  const repo = new StudioRepository(new MockStorage());
  const all = repo.loadDatabase().projects;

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

test('project CRUD lifecycle updates counts, toggles draft/published, and resets cleanly', () => {
  const repo = new StudioRepository(new MockStorage());
  const initialCount = repo.loadDatabase().projects.length;

  const created = repo.upsertProject({
    title: 'Kinetic Glass Prototype',
    slug: 'kinetic-glass-prototype',
    summary: 'Interactive glass study for testing repository lifecycle.',
    description: 'Detailed architectural description of the kinetic glass prototype.',
    process: 'Sketched geometry and verified optical reflections.',
    departmentId: 'web',
    projectType: 'Web Experiment (Demo)',
    tools: ['TypeScript', 'Three.js'],
    tags: ['Glass'],
    role: 'Creative Engineer',
    timeline: 'Test Run',
    thumbnail: '/src/assets/images/project_kinetic_web_1796368598092.jpg',
    heroMedia: '/src/assets/images/project_kinetic_web_1796368598092.jpg',
    visualKind: 'image',
    gallery: [],
    featured: false,
    status: 'draft',
    lifecycleStage: 'prototype',
    seoTitle: 'Kinetic Glass Prototype',
    seoDescription: 'Test SEO description for prototype.',
  });

  assert.equal(repo.loadDatabase().projects.length, initialCount + 1);
  assert.equal(repo.getProjectBySlug('kinetic-glass-prototype', false), undefined);
  assert.ok(repo.getProjectBySlug('kinetic-glass-prototype', true));

  const published = repo.toggleProjectStatus(created.id);
  assert.equal(published.status, 'published');
  assert.ok(repo.getProjectBySlug('kinetic-glass-prototype', false));

  repo.deleteProject(created.id);
  assert.equal(repo.loadDatabase().projects.length, initialCount);

  repo.updateSiteSettings({ heroHeadline: 'CUSTOM HEADLINE TEST' });
  assert.equal(repo.loadDatabase().siteSettings.heroHeadline, 'CUSTOM HEADLINE TEST');

  const reset = repo.resetDemoData();
  assert.equal(reset.siteSettings.heroHeadline, 'BEYOND DIGITAL. INTO CREATION.');
});

test('contact enquiry validation and duplicate submission protection work reliably', () => {
  const invalid = contactEnquirySchema.safeParse({
    name: 'A',
    email: 'invalid-email',
    projectType: '',
    message: 'too short',
    consent: false,
  });
  assert.equal(invalid.success, false);

  const valid = contactEnquirySchema.safeParse({
    name: 'Jordan Lee',
    email: 'jordan@example.com',
    projectType: '3D Models',
    budgetRange: 'Exploratory',
    message: 'Exploring a dark interactive 3D exhibition concept for an architecture showcase.',
    consent: true,
  });
  assert.equal(valid.success, true);

  const repo = new StudioRepository(new MockStorage());
  if (valid.success) {
    repo.submitEnquiry(valid.data);
    assert.throws(
      () => repo.submitEnquiry(valid.data),
      /Duplicate submission detected/,
    );
  }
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
