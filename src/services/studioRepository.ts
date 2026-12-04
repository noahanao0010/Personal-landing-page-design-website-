import { createSeedDatabase } from '../data/seed';
import {
  ActivityLog,
  AdminUser,
  Article,
  AssetCategory,
  Book,
  Category,
  ContactEnquiry,
  DepartmentId,
  DigitalAsset,
  LifecycleStage,
  Project,
  PublishStatus,
  SiteSettings,
  StudioDatabase,
} from '../types/studio';

export const STORAGE_KEY = 'ryt_nao_studio_db_v1';
export const DEMO_SESSION_KEY = 'ryt_nao_demo_session_v1';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class MemoryStorageAdapter implements StorageAdapter {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

function getDefaultStorage(): StorageAdapter {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return new MemoryStorageAdapter();
}

export interface ProjectFilterOptions {
  search?: string;
  departmentId?: DepartmentId | 'all';
  status?: PublishStatus | 'all';
  lifecycle?: LifecycleStage | 'all';
  sort?: 'newest' | 'oldest' | 'title';
}

export function filterAndSortProjects(
  projects: Project[],
  options: ProjectFilterOptions = {},
): Project[] {
  const {
    search = '',
    departmentId = 'all',
    status = 'published',
    lifecycle = 'all',
    sort = 'newest',
  } = options;

  const query = search.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    if (status !== 'all' && project.status !== status) return false;
    if (departmentId !== 'all' && project.departmentId !== departmentId) return false;
    if (lifecycle !== 'all' && project.lifecycleStage !== lifecycle) return false;

    if (!query) return true;
    return (
      project.title.toLowerCase().includes(query) ||
      project.summary.toLowerCase().includes(query) ||
      project.projectType.toLowerCase().includes(query) ||
      project.tools.some((tool) => tool.toLowerCase().includes(query)) ||
      project.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'title') {
      return a.title.localeCompare(b.title);
    }
    const timeA = Date.parse(a.updatedAt) || 0;
    const timeB = Date.parse(b.updatedAt) || 0;
    return sort === 'oldest' ? timeA - timeB : timeB - timeA;
  });
}

export interface AssetFilterOptions {
  search?: string;
  category?: AssetCategory | 'All';
  sort?: 'newest' | 'title' | 'type';
}

export function filterAndSortAssets(
  assets: DigitalAsset[],
  options: AssetFilterOptions = {},
): DigitalAsset[] {
  const { search = '', category = 'All', sort = 'newest' } = options;
  const query = search.trim().toLowerCase();

  const filtered = assets.filter((asset) => {
    if (category !== 'All' && asset.category !== category) return false;
    if (!query) return true;
    return (
      asset.title.toLowerCase().includes(query) ||
      asset.fileType.toLowerCase().includes(query) ||
      asset.description.toLowerCase().includes(query) ||
      asset.compatibility.toLowerCase().includes(query)
    );
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title);
    if (sort === 'type') return a.fileType.localeCompare(b.fileType);
    return (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0);
  });
}

function isValidDatabaseShape(candidate: unknown): candidate is StudioDatabase {
  if (!candidate || typeof candidate !== 'object') return false;
  const db = candidate as Partial<StudioDatabase>;
  return (
    Array.isArray(db.projects) &&
    Array.isArray(db.departments) &&
    Array.isArray(db.assets) &&
    Array.isArray(db.articles) &&
    Array.isArray(db.books) &&
    Array.isArray(db.experiments) &&
    Array.isArray(db.categories) &&
    Array.isArray(db.enquiries) &&
    Array.isArray(db.activityLogs) &&
    Boolean(db.siteSettings && typeof db.siteSettings.heroHeadline === 'string')
  );
}

export class StudioRepository {
  private storage: StorageAdapter;
  private listeners = new Set<() => void>();
  private recentEnquiryHashes = new Map<string, number>();

  constructor(storage?: StorageAdapter) {
    this.storage = storage ?? getDefaultStorage();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  loadDatabase(): StudioDatabase {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedDatabase();
        this.saveDatabase(seed, false);
        return seed;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidDatabaseShape(parsed)) {
        const seed = createSeedDatabase();
        this.saveDatabase(seed, false);
        return seed;
      }
      return parsed;
    } catch {
      const seed = createSeedDatabase();
      this.saveDatabase(seed, false);
      return seed;
    }
  }

  private saveDatabase(db: StudioDatabase, shouldNotify = true): void {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Safe no-op if storage quota is unavailable
    }
    if (shouldNotify) {
      this.notify();
    }
  }

  private appendLog(
    db: StudioDatabase,
    action: string,
    entityType: ActivityLog['entityType'],
    entityTitle: string,
    actor = 'Studio Director (Demo)',
  ): ActivityLog[] {
    const entry: ActivityLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      entityType,
      entityTitle,
      actor,
      timestamp: new Date().toISOString(),
    };
    return [entry, ...db.activityLogs].slice(0, 40);
  }

  resetDemoData(): StudioDatabase {
    const fresh = createSeedDatabase();
    fresh.activityLogs = this.appendLog(
      fresh,
      'Reset demonstration workspace to initial seed',
      'settings',
      'Demo Workspace',
    );
    this.saveDatabase(fresh);
    return fresh;
  }

  // Projects
  listProjects(options?: ProjectFilterOptions): Project[] {
    const db = this.loadDatabase();
    return filterAndSortProjects(db.projects, options);
  }

  getProjectBySlug(slug: string, includeDrafts = false): Project | undefined {
    const db = this.loadDatabase();
    return db.projects.find(
      (p) => p.slug === slug && (includeDrafts || p.status === 'published'),
    );
  }

  getProjectById(id: string): Project | undefined {
    return this.loadDatabase().projects.find((p) => p.id === id);
  }

  upsertProject(
    input: Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'isDemo'> & { id?: string },
  ): Project {
    const db = this.loadDatabase();
    const now = new Date().toISOString();
    const existingIndex = input.id ? db.projects.findIndex((p) => p.id === input.id) : -1;

    const duplicateSlug = db.projects.find(
      (p) => p.slug === input.slug && p.id !== input.id,
    );
    if (duplicateSlug) {
      throw new Error(`Another project already uses the slug "${input.slug}".`);
    }

    if (existingIndex >= 0) {
      const prev = db.projects[existingIndex];
      const updated: Project = {
        ...prev,
        ...input,
        id: prev.id,
        createdAt: prev.createdAt,
        updatedAt: now,
        isDemo: true,
      };
      const projects = [...db.projects];
      projects[existingIndex] = updated;
      this.saveDatabase({
        ...db,
        projects,
        activityLogs: this.appendLog(db, 'Updated project', 'project', updated.title),
      });
      return updated;
    }

    const created: Project = {
      ...input,
      id: `proj-${Date.now().toString(36)}`,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    this.saveDatabase({
      ...db,
      projects: [created, ...db.projects],
      activityLogs: this.appendLog(db, 'Created project', 'project', created.title),
    });
    return created;
  }

  toggleProjectStatus(id: string): Project {
    const db = this.loadDatabase();
    const target = db.projects.find((p) => p.id === id);
    if (!target) throw new Error('Project not found.');
    const nextStatus: PublishStatus = target.status === 'published' ? 'draft' : 'published';
    const updated: Project = {
      ...target,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    this.saveDatabase({
      ...db,
      projects: db.projects.map((p) => (p.id === id ? updated : p)),
      activityLogs: this.appendLog(
        db,
        nextStatus === 'published' ? 'Published project' : 'Moved project to draft',
        'project',
        updated.title,
      ),
    });
    return updated;
  }

  deleteProject(id: string): void {
    const db = this.loadDatabase();
    const target = db.projects.find((p) => p.id === id);
    if (!target) return;
    this.saveDatabase({
      ...db,
      projects: db.projects.filter((p) => p.id !== id),
      siteSettings: {
        ...db.siteSettings,
        featuredProjectIds: db.siteSettings.featuredProjectIds.filter((fid) => fid !== id),
      },
      activityLogs: this.appendLog(db, 'Deleted project', 'project', target.title),
    });
  }

  // Assets
  listAssets(options?: AssetFilterOptions): DigitalAsset[] {
    return filterAndSortAssets(this.loadDatabase().assets, options);
  }

  createAsset(
    input: Omit<DigitalAsset, 'id' | 'createdAt' | 'updatedAt' | 'isDemo'>,
  ): DigitalAsset {
    const db = this.loadDatabase();
    const now = new Date().toISOString();
    const created: DigitalAsset = {
      ...input,
      id: `asset-${Date.now().toString(36)}`,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    this.saveDatabase({
      ...db,
      assets: [created, ...db.assets],
      activityLogs: this.appendLog(db, 'Added demo asset', 'asset', created.title),
    });
    return created;
  }

  updateAsset(id: string, patch: Partial<DigitalAsset>): DigitalAsset {
    const db = this.loadDatabase();
    const existing = db.assets.find((a) => a.id === id);
    if (!existing) throw new Error('Asset not found.');
    const updated: DigitalAsset = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };
    this.saveDatabase({
      ...db,
      assets: db.assets.map((a) => (a.id === id ? updated : a)),
      activityLogs: this.appendLog(db, 'Updated asset metadata', 'asset', updated.title),
    });
    return updated;
  }

  deleteAsset(id: string): void {
    const db = this.loadDatabase();
    const target = db.assets.find((a) => a.id === id);
    if (!target) return;
    this.saveDatabase({
      ...db,
      assets: db.assets.filter((a) => a.id !== id),
      activityLogs: this.appendLog(db, 'Removed demo asset', 'asset', target.title),
    });
  }

  // Categories
  listCategories(): Category[] {
    return this.loadDatabase().categories;
  }

  upsertCategory(
    input: Omit<Category, 'id' | 'createdAt'> & { id?: string },
  ): Category {
    const db = this.loadDatabase();
    const duplicate = db.categories.find(
      (c) => c.slug === input.slug && c.id !== input.id,
    );
    if (duplicate) {
      throw new Error(`Category slug "${input.slug}" already exists.`);
    }

    if (input.id) {
      const existing = db.categories.find((c) => c.id === input.id);
      if (!existing) throw new Error('Category not found.');
      const updated: Category = { ...existing, ...input, id: existing.id };
      this.saveDatabase({
        ...db,
        categories: db.categories.map((c) => (c.id === input.id ? updated : c)),
        activityLogs: this.appendLog(db, 'Updated category', 'category', updated.name),
      });
      return updated;
    }

    const created: Category = {
      ...input,
      id: `cat-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    this.saveDatabase({
      ...db,
      categories: [...db.categories, created],
      activityLogs: this.appendLog(db, 'Created category', 'category', created.name),
    });
    return created;
  }

  deleteCategory(id: string): void {
    const db = this.loadDatabase();
    const target = db.categories.find((c) => c.id === id);
    if (!target) return;
    this.saveDatabase({
      ...db,
      categories: db.categories.filter((c) => c.id !== id),
      activityLogs: this.appendLog(db, 'Deleted category', 'category', target.name),
    });
  }

  // Articles & Books
  listArticles(includeDrafts = false): Article[] {
    const articles = this.loadDatabase().articles;
    return includeDrafts ? articles : articles.filter((a) => a.status === 'published');
  }

  getArticleBySlug(slug: string, includeDrafts = false): Article | undefined {
    return this.loadDatabase().articles.find(
      (a) => a.slug === slug && (includeDrafts || a.status === 'published'),
    );
  }

  upsertArticle(
    input: Omit<Article, 'id' | 'updatedAt' | 'isDemo'> & { id?: string },
  ): Article {
    const db = this.loadDatabase();
    const now = new Date().toISOString();
    const duplicate = db.articles.find(
      (a) => a.slug === input.slug && a.id !== input.id,
    );
    if (duplicate) {
      throw new Error(`Another article already uses slug "${input.slug}".`);
    }

    if (input.id) {
      const existing = db.articles.find((a) => a.id === input.id);
      if (!existing) throw new Error('Article not found.');
      const updated: Article = {
        ...existing,
        ...input,
        id: existing.id,
        updatedAt: now,
        isDemo: true,
      };
      this.saveDatabase({
        ...db,
        articles: db.articles.map((a) => (a.id === input.id ? updated : a)),
        activityLogs: this.appendLog(db, 'Updated journal article', 'article', updated.title),
      });
      return updated;
    }

    const created: Article = {
      ...input,
      id: `art-${Date.now().toString(36)}`,
      updatedAt: now,
      isDemo: true,
    };
    this.saveDatabase({
      ...db,
      articles: [created, ...db.articles],
      activityLogs: this.appendLog(db, 'Created journal article', 'article', created.title),
    });
    return created;
  }

  deleteArticle(id: string): void {
    const db = this.loadDatabase();
    const target = db.articles.find((a) => a.id === id);
    if (!target) return;
    this.saveDatabase({
      ...db,
      articles: db.articles.filter((a) => a.id !== id),
      activityLogs: this.appendLog(db, 'Deleted journal article', 'article', target.title),
    });
  }

  listBooks(includeDrafts = false): Book[] {
    const books = this.loadDatabase().books;
    return includeDrafts ? books : books.filter((b) => b.status === 'published');
  }

  upsertBook(input: Omit<Book, 'id' | 'updatedAt' | 'isDemo'> & { id?: string }): Book {
    const db = this.loadDatabase();
    const now = new Date().toISOString();
    if (input.id) {
      const existing = db.books.find((b) => b.id === input.id);
      if (!existing) throw new Error('Book not found.');
      const updated: Book = { ...existing, ...input, id: existing.id, updatedAt: now };
      this.saveDatabase({
        ...db,
        books: db.books.map((b) => (b.id === input.id ? updated : b)),
        activityLogs: this.appendLog(db, 'Updated digital book', 'book', updated.title),
      });
      return updated;
    }

    const created: Book = {
      ...input,
      id: `book-${Date.now().toString(36)}`,
      updatedAt: now,
      isDemo: true,
    };
    this.saveDatabase({
      ...db,
      books: [created, ...db.books],
      activityLogs: this.appendLog(db, 'Created digital book', 'book', created.title),
    });
    return created;
  }

  deleteBook(id: string): void {
    const db = this.loadDatabase();
    const target = db.books.find((b) => b.id === id);
    if (!target) return;
    this.saveDatabase({
      ...db,
      books: db.books.filter((b) => b.id !== id),
      activityLogs: this.appendLog(db, 'Deleted digital book', 'book', target.title),
    });
  }

  // Contact Enquiries (Local demonstration submission with duplicate protection)
  submitEnquiry(input: {
    name: string;
    email: string;
    projectType: string;
    budgetRange?: string;
    message: string;
    consent: boolean;
  }): ContactEnquiry {
    const signature = `${input.email.toLowerCase()}::${input.message.trim().slice(0, 80)}`;
    const nowMs = Date.now();
    const previousMs = this.recentEnquiryHashes.get(signature);
    if (previousMs && nowMs - previousMs < 15000) {
      throw new Error(
        'Duplicate submission detected. Your demonstration enquiry was already recorded moments ago.',
      );
    }

    const db = this.loadDatabase();
    const created: ContactEnquiry = {
      id: `enq-${nowMs.toString(36)}`,
      name: input.name,
      email: input.email,
      projectType: input.projectType,
      budgetRange: input.budgetRange || 'Not specified',
      message: input.message,
      consent: input.consent,
      status: 'new',
      createdAt: new Date(nowMs).toISOString(),
      isDemoSubmission: true,
    };

    this.recentEnquiryHashes.set(signature, nowMs);
    this.saveDatabase({
      ...db,
      enquiries: [created, ...db.enquiries],
      activityLogs: this.appendLog(
        db,
        'Recorded demo enquiry',
        'enquiry',
        `${created.name} (${created.projectType})`,
        created.name,
      ),
    });
    return created;
  }

  updateEnquiryStatus(id: string, status: ContactEnquiry['status']): void {
    const db = this.loadDatabase();
    this.saveDatabase({
      ...db,
      enquiries: db.enquiries.map((e) => (e.id === id ? { ...e, status } : e)),
      activityLogs: this.appendLog(db, `Marked enquiry ${status}`, 'enquiry', id),
    });
  }

  // Site Settings & Homepage
  updateSiteSettings(patch: Partial<SiteSettings>): SiteSettings {
    const db = this.loadDatabase();
    const updated: SiteSettings = {
      ...db.siteSettings,
      ...patch,
      departments: undefined as never,
    } as SiteSettings;
    // Keep clean SiteSettings shape
    const nextSettings: SiteSettings = {
      brandName: patch.brandName ?? db.siteSettings.brandName,
      tagline: patch.tagline ?? db.siteSettings.tagline,
      positioning: patch.positioning ?? db.siteSettings.positioning,
      heroHeadline: patch.heroHeadline ?? db.siteSettings.heroHeadline,
      heroSupportingCopy: patch.heroSupportingCopy ?? db.siteSettings.heroSupportingCopy,
      primaryCtaLabel: patch.primaryCtaLabel ?? db.siteSettings.primaryCtaLabel,
      secondaryCtaLabel: patch.secondaryCtaLabel ?? db.siteSettings.secondaryCtaLabel,
      heroArtworkMode: patch.heroArtworkMode ?? db.siteSettings.heroArtworkMode,
      featuredProjectIds: patch.featuredProjectIds ?? db.siteSettings.featuredProjectIds,
      visibleDepartmentIds: patch.visibleDepartmentIds ?? db.siteSettings.visibleDepartmentIds,
      journalPreviewCount: patch.journalPreviewCount ?? db.siteSettings.journalPreviewCount,
      contactAvailability: patch.contactAvailability ?? db.siteSettings.contactAvailability,
      studioEmail: patch.studioEmail ?? db.siteSettings.studioEmail,
      aboutIntro: patch.aboutIntro ?? db.siteSettings.aboutIntro,
      aboutPhilosophy: patch.aboutPhilosophy ?? db.siteSettings.aboutPhilosophy,
      aboutApproach: patch.aboutApproach ?? db.siteSettings.aboutApproach,
      isDemo: true,
    };

    const nextDepartments = db.departments.map((dept) => ({
      ...dept,
      visible: nextSettings.visibleDepartmentIds.includes(dept.id),
    }));

    void updated;
    this.saveDatabase({
      ...db,
      departments: nextDepartments,
      siteSettings: nextSettings,
      activityLogs: this.appendLog(db, 'Updated studio settings', 'settings', 'Site Configuration'),
    });
    return nextSettings;
  }

  // Demo Session State (never stores passwords/secrets in localStorage)
  getDemoAdminSession(): AdminUser | null {
    try {
      const raw =
        typeof window !== 'undefined' && window.sessionStorage
          ? window.sessionStorage.getItem(DEMO_SESSION_KEY)
          : this.storage.getItem(DEMO_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AdminUser>;
      if (!parsed.email || parsed.authMode !== 'demo_access') return null;
      return parsed as AdminUser;
    } catch {
      return null;
    }
  }

  startDemoAdminSession(email: string): AdminUser {
    const user: AdminUser = {
      id: 'demo-director',
      displayName: 'Studio Director (Demo)',
      email,
      role: 'Studio Director (Demo)',
      authMode: 'demo_access',
      lastActiveAt: new Date().toISOString(),
    };
    const serialized = JSON.stringify(user);
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(DEMO_SESSION_KEY, serialized);
    } else {
      this.storage.setItem(DEMO_SESSION_KEY, serialized);
    }
    const db = this.loadDatabase();
    this.saveDatabase({
      ...db,
      activityLogs: this.appendLog(db, 'Entered Control Room (Demo Access)', 'session', email),
    });
    return user;
  }

  clearDemoAdminSession(): void {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    } else {
      this.storage.removeItem(DEMO_SESSION_KEY);
    }
    const db = this.loadDatabase();
    this.saveDatabase({
      ...db,
      activityLogs: this.appendLog(db, 'Signed out of Demo Control Room', 'session', 'Admin Session'),
    });
  }
}

export const studioRepo = new StudioRepository();
