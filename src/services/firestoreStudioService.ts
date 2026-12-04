import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedDatabase } from '../data/seed';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAILS,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  ActivityLog,
  AdminMember,
  AdminUser,
  Article,
  Book,
  Category,
  ContactEnquiry,
  Department,
  DepartmentId,
  DigitalAsset,
  Experiment,
  PaymentRecord,
  PaymentStatus,
  Project,
  PublishStatus,
  SiteSettings,
} from '../types/studio';
import { stripUndefined } from './studioRepository';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function resolveAdminUser(firebaseUser: User | null): Promise<{
  isAuthorized: boolean;
  adminUser: AdminUser | null;
}> {
  if (!firebaseUser || !firebaseUser.email || !firebaseUser.emailVerified) {
    return { isAuthorized: false, adminUser: null };
  }

  const normalizedEmail = firebaseUser.email.toLowerCase();
  const isBootstrapped = (BOOTSTRAPPED_ADMIN_EMAILS as readonly string[]).includes(normalizedEmail);

  let role: AdminUser['role'] = 'Studio Director';
  let isDelegated = false;

  if (!isBootstrapped) {
    try {
      const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      if (snap.exists()) {
        const data = snap.data() as Partial<AdminMember>;
        isDelegated = true;
        role = data.role === 'Studio Director' ? 'Studio Director' : 'Studio Admin';
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `admins/${firebaseUser.uid}`);
    }
  }

  if (!isBootstrapped && !isDelegated) {
    return { isAuthorized: false, adminUser: null };
  }

  return {
    isAuthorized: true,
    adminUser: {
      id: firebaseUser.uid,
      displayName: firebaseUser.displayName || normalizedEmail.split('@')[0],
      email: firebaseUser.email,
      photoURL: firebaseUser.photoURL ?? undefined,
      role,
      authMode: 'firebase_google',
      emailVerified: firebaseUser.emailVerified,
      lastActiveAt: new Date().toISOString(),
    },
  };
}

export async function logStudioActivity(
  action: string,
  entityType: ActivityLog['entityType'],
  entityTitle: string,
  actorOverride?: string,
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  const logId = `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `activityLogs/${logId}`;
  try {
    await setDoc(doc(db, 'activityLogs', logId), {
      id: logId,
      action: action.slice(0, 140),
      entityType,
      entityTitle: entityTitle.slice(0, 180) || 'Untitled',
      actor: (actorOverride || currentUser.displayName || currentUser.email || 'Studio Admin').slice(0, 120),
      actorUid: currentUser.uid,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedCatalogToFirestore(forceReset = false): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Authentication required to initialize studio catalog.');
  }

  try {
    if (!forceReset) {
      const existingSettings = await getDoc(doc(db, 'siteSettings', 'main'));
      if (existingSettings.exists()) {
        return false;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteSettings/main');
  }

  const seed = createSeedDatabase();
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();

  batch.set(
    doc(db, 'siteSettings', 'main'),
    stripUndefined({
      ...seed.siteSettings,
      updatedAt: nowIso,
      updatedByUid: currentUser.uid,
    }),
  );

  for (const dept of seed.departments) {
    batch.set(doc(db, 'departments', dept.id), stripUndefined({ ...dept, updatedAt: nowIso }));
  }
  for (const project of seed.projects) {
    batch.set(doc(db, 'projects', project.id), stripUndefined(project));
  }
  for (const asset of seed.assets) {
    batch.set(doc(db, 'assets', asset.id), stripUndefined(asset));
  }
  for (const article of seed.articles) {
    batch.set(doc(db, 'articles', article.id), stripUndefined(article));
  }
  for (const book of seed.books) {
    batch.set(doc(db, 'books', book.id), stripUndefined(book));
  }
  for (const exp of seed.experiments) {
    batch.set(doc(db, 'experiments', exp.id), stripUndefined(exp));
  }
  for (const category of seed.categories) {
    batch.set(doc(db, 'categories', category.id), stripUndefined(category));
  }

  try {
    await batch.commit();
    await logStudioActivity(
      forceReset ? 'Restored default studio catalog in Firestore' : 'Initialized Ryt_Nao catalog in Firestore',
      'settings',
      'Ryt_Nao Studio Catalog',
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch:seedCatalogToFirestore');
  }
}

export interface SubscriptionHandlers {
  onSiteSettings: (settings: SiteSettings | null) => void;
  onDepartments: (departments: Department[]) => void;
  onProjects: (projects: Project[]) => void;
  onAssets: (assets: DigitalAsset[]) => void;
  onArticles: (articles: Article[]) => void;
  onBooks: (books: Book[]) => void;
  onExperiments: (experiments: Experiment[]) => void;
  onCategories: (categories: Category[]) => void;
  onEnquiries?: (enquiries: ContactEnquiry[]) => void;
  onPayments?: (payments: PaymentRecord[]) => void;
  onActivityLogs?: (logs: ActivityLog[]) => void;
  onAdmins?: (admins: AdminMember[]) => void;
}

export function subscribeStudioCollections(
  isAdmin: boolean,
  handlers: SubscriptionHandlers,
): () => void {
  const unsubscribers: Array<() => void> = [];

  unsubscribers.push(
    onSnapshot(
      doc(db, 'siteSettings', 'main'),
      (snap) => {
        handlers.onSiteSettings(snap.exists() ? (snap.data() as SiteSettings) : null);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'siteSettings/main'),
    ),
  );

  const deptRef = isAdmin
    ? collection(db, 'departments')
    : query(collection(db, 'departments'), where('visible', '==', true));
  unsubscribers.push(
    onSnapshot(
      deptRef,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Department)
          .sort((a, b) => a.number.localeCompare(b.number));
        handlers.onDepartments(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'departments'),
    ),
  );

  const projectsRef = isAdmin
    ? collection(db, 'projects')
    : query(collection(db, 'projects'), where('status', '==', 'published'));
  unsubscribers.push(
    onSnapshot(
      projectsRef,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Project)
          .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
        handlers.onProjects(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'projects'),
    ),
  );

  const assetsRef = query(
    collection(db, 'assets'),
    where('downloadStatus', 'in', ['available', 'license_required', 'internal_only']),
  );
  unsubscribers.push(
    onSnapshot(
      assetsRef,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as DigitalAsset)
          .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
        handlers.onAssets(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'assets'),
    ),
  );

  const articlesRef = isAdmin
    ? collection(db, 'articles')
    : query(collection(db, 'articles'), where('status', '==', 'published'));
  unsubscribers.push(
    onSnapshot(
      articlesRef,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Article)
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
        handlers.onArticles(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'articles'),
    ),
  );

  const booksRef = isAdmin
    ? collection(db, 'books')
    : query(collection(db, 'books'), where('status', '==', 'published'));
  unsubscribers.push(
    onSnapshot(
      booksRef,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Book)
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
        handlers.onBooks(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'books'),
    ),
  );

  const experimentsRef = isAdmin
    ? collection(db, 'experiments')
    : query(collection(db, 'experiments'), where('status', '==', 'published'));
  unsubscribers.push(
    onSnapshot(
      experimentsRef,
      (snap) => {
        handlers.onExperiments(snap.docs.map((d) => d.data() as Experiment));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'experiments'),
    ),
  );

  const categoriesRef = query(
    collection(db, 'categories'),
    where('scope', 'in', ['project', 'asset', 'publication']),
  );
  unsubscribers.push(
    onSnapshot(
      categoriesRef,
      (snap) => {
        handlers.onCategories(snap.docs.map((d) => d.data() as Category));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'categories'),
    ),
  );

  if (isAdmin) {
    if (handlers.onEnquiries) {
      const cb = handlers.onEnquiries;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'enquiries'), orderBy('createdAt', 'desc')),
          (snap) => {
            const list: ContactEnquiry[] = snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: raw.id,
                name: raw.name,
                email: raw.email,
                phone: raw.phone,
                company: raw.company,
                projectType: raw.projectType,
                budgetRange: raw.budgetRange,
                message: raw.message,
                consent: raw.consent,
                status: raw.status,
                createdAt: timestampToIso(raw.createdAt),
                updatedAt: raw.updatedAt ? timestampToIso(raw.updatedAt) : undefined,
              };
            });
            cb(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'enquiries'),
        ),
      );
    }

    if (handlers.onPayments) {
      const cb = handlers.onPayments;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'payments'), orderBy('createdAt', 'desc')),
          (snap) => {
            const list: PaymentRecord[] = snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: raw.id,
                receiptId: raw.receiptId,
                payerName: raw.payerName,
                payerEmail: raw.payerEmail,
                projectRef: raw.projectRef,
                purpose: raw.purpose,
                region: raw.region,
                railId: raw.railId,
                currency: raw.currency,
                baseAmountMajor: raw.baseAmountMajor,
                totalPayableMajor: raw.totalPayableMajor,
                inrEquivalentMajor: raw.inrEquivalentMajor,
                maskedProofRef: raw.maskedProofRef,
                gatewayMode: raw.gatewayMode,
                gatewayOrderId: raw.gatewayOrderId,
                serverSignature: raw.serverSignature,
                receiptHmac: raw.receiptHmac,
                status: raw.status,
                adminNote: raw.adminNote,
                createdAt: timestampToIso(raw.createdAt),
                updatedAt: raw.updatedAt ? timestampToIso(raw.updatedAt) : undefined,
              };
            });
            cb(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'payments'),
        ),
      );
    }

    if (handlers.onActivityLogs) {
      const cb = handlers.onActivityLogs;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'activityLogs'), orderBy('timestamp', 'desc')),
          (snap) => {
            const list: ActivityLog[] = snap.docs.slice(0, 40).map((d) => {
              const raw = d.data();
              return {
                id: raw.id,
                action: raw.action,
                entityType: raw.entityType,
                entityTitle: raw.entityTitle,
                actor: raw.actor,
                actorUid: raw.actorUid,
                timestamp: timestampToIso(raw.timestamp),
              };
            });
            cb(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'activityLogs'),
        ),
      );
    }

    if (handlers.onAdmins) {
      const cb = handlers.onAdmins;
      unsubscribers.push(
        onSnapshot(
          collection(db, 'admins'),
          (snap) => {
            const list: AdminMember[] = snap.docs.map((d) => {
              const raw = d.data();
              return {
                uid: raw.uid,
                email: raw.email,
                displayName: raw.displayName,
                role: raw.role,
                addedByUid: raw.addedByUid,
                createdAt: timestampToIso(raw.createdAt),
              };
            });
            cb(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'admins'),
        ),
      );
    }
  }

  return () => {
    for (const unsub of unsubscribers) {
      unsub();
    }
  };
}

// ---------------------------------------------------------------------------
// CRUD Operations (Firestore + handleFirestoreError)
// ---------------------------------------------------------------------------
const recentEnquiryHashes = new Map<string, number>();

export async function submitEnquiryToFirestore(input: {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  projectType: string;
  budgetRange?: string;
  message: string;
  consent: boolean;
}): Promise<ContactEnquiry> {
  const signature = `${input.email.toLowerCase()}::${input.message.trim().slice(0, 80)}`;
  const nowMs = Date.now();
  const previousMs = recentEnquiryHashes.get(signature);
  if (previousMs && nowMs - previousMs < 15000) {
    throw new Error('Duplicate submission detected. Your brief was already sent moments ago.');
  }

  const enquiryId = `enq-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `enquiries/${enquiryId}`;

  const payload = stripUndefined({
    id: enquiryId,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone?.trim() ? input.phone.trim() : undefined,
    company: input.company?.trim() ? input.company.trim() : undefined,
    projectType: input.projectType.trim(),
    budgetRange: input.budgetRange?.trim() ? input.budgetRange.trim() : undefined,
    message: input.message.trim(),
    consent: true,
    status: 'new' as const,
    createdAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'enquiries', enquiryId), payload);
    recentEnquiryHashes.set(signature, nowMs);
    return {
      id: enquiryId,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      company: payload.company,
      projectType: payload.projectType,
      budgetRange: payload.budgetRange,
      message: payload.message,
      consent: true,
      status: 'new',
      createdAt: new Date(nowMs).toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEnquiryStatusInFirestore(
  id: string,
  status: ContactEnquiry['status'],
): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logStudioActivity(`Marked enquiry ${status}`, 'enquiry', id);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEnquiryInFirestore(id: string): Promise<void> {
  const path = `enquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'enquiries', id));
    await logStudioActivity('Deleted enquiry', 'enquiry', id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordVerifiedPaymentToFirestore(
  input: Omit<PaymentRecord, 'createdAt' | 'updatedAt' | 'status' | 'adminNote'>,
): Promise<void> {
  const path = `payments/${input.id}`;
  const payload = stripUndefined({
    id: input.id,
    receiptId: input.receiptId,
    payerName: input.payerName.trim(),
    payerEmail: input.payerEmail.trim(),
    projectRef: input.projectRef?.trim() ? input.projectRef.trim() : undefined,
    purpose: input.purpose.trim(),
    region: input.region,
    railId: input.railId,
    currency: input.currency,
    baseAmountMajor: input.baseAmountMajor,
    totalPayableMajor: input.totalPayableMajor,
    inrEquivalentMajor: input.inrEquivalentMajor,
    maskedProofRef: input.maskedProofRef,
    gatewayMode: input.gatewayMode,
    gatewayOrderId: input.gatewayOrderId?.trim() ? input.gatewayOrderId.trim() : undefined,
    serverSignature: input.serverSignature,
    receiptHmac: input.receiptHmac,
    status: 'awaiting_settlement' as const,
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'payments', input.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePaymentStatusInFirestore(
  id: string,
  status: PaymentStatus,
  adminNote?: string,
): Promise<void> {
  const path = `payments/${id}`;
  try {
    await updateDoc(
      doc(db, 'payments', id),
      stripUndefined({
        status,
        adminNote: adminNote?.trim() ? adminNote.trim().slice(0, 400) : undefined,
        updatedAt: serverTimestamp(),
      }),
    );
    await logStudioActivity(`Marked payment ${status}`, 'payment', id);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertProjectInFirestore(
  input: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: string },
): Promise<Project> {
  const nowIso = new Date().toISOString();
  const projectId = input.id || `proj-${Date.now().toString(36)}`;
  const path = `projects/${projectId}`;

  try {
    const slugCheck = await getDocs(query(collection(db, 'projects'), where('slug', '==', input.slug)));
    const conflict = slugCheck.docs.find((d) => d.id !== projectId);
    if (conflict) {
      throw new Error(`Another project already uses the slug "${input.slug}".`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('already uses the slug')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  const record: Project = stripUndefined({
    ...input,
    id: projectId,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  });

  try {
    await setDoc(doc(db, 'projects', projectId), record);
    await logStudioActivity(input.id ? 'Updated project' : 'Created project', 'project', record.title);
    return record;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleProjectStatusInFirestore(project: Project): Promise<PublishStatus> {
  const nextStatus: PublishStatus = project.status === 'published' ? 'draft' : 'published';
  const path = `projects/${project.id}`;
  try {
    await updateDoc(doc(db, 'projects', project.id), {
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
    await logStudioActivity(
      nextStatus === 'published' ? 'Published project' : 'Moved project to draft',
      'project',
      project.title,
    );
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectInFirestore(
  project: Project,
  currentSettings: SiteSettings,
): Promise<void> {
  const path = `projects/${project.id}`;
  try {
    await deleteDoc(doc(db, 'projects', project.id));
    if (currentSettings.featuredProjectIds.includes(project.id)) {
      const nextFeatured = currentSettings.featuredProjectIds.filter((fid) => fid !== project.id);
      if (nextFeatured.length >= 1) {
        await updateDoc(doc(db, 'siteSettings', 'main'), {
          featuredProjectIds: nextFeatured,
          updatedAt: new Date().toISOString(),
          updatedByUid: auth.currentUser?.uid || 'system',
        });
      }
    }
    await logStudioActivity('Deleted project', 'project', project.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAssetInFirestore(
  input: Omit<DigitalAsset, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<DigitalAsset> {
  const nowIso = new Date().toISOString();
  const assetId = `asset-${Date.now().toString(36)}`;
  const path = `assets/${assetId}`;
  const created: DigitalAsset = stripUndefined({
    ...input,
    id: assetId,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  try {
    await setDoc(doc(db, 'assets', assetId), created);
    await logStudioActivity('Created asset', 'asset', created.title);
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAssetInFirestore(
  assetId: string,
  patch: Partial<DigitalAsset>,
): Promise<void> {
  const path = `assets/${assetId}`;
  try {
    await updateDoc(
      doc(db, 'assets', assetId),
      stripUndefined({
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    );
    await logStudioActivity('Updated asset metadata', 'asset', patch.title || assetId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAssetInFirestore(asset: DigitalAsset): Promise<void> {
  const path = `assets/${asset.id}`;
  try {
    await deleteDoc(doc(db, 'assets', asset.id));
    await logStudioActivity('Removed asset', 'asset', asset.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCategoryInFirestore(
  input: Omit<Category, 'id' | 'createdAt'> & { id?: string; createdAt?: string },
): Promise<Category> {
  const categoryId = input.id || `cat-${Date.now().toString(36)}`;
  const path = `categories/${categoryId}`;
  const created: Category = stripUndefined({
    ...input,
    id: categoryId,
    createdAt: input.createdAt || new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'categories', categoryId), created);
    await logStudioActivity(input.id ? 'Updated category' : 'Created category', 'category', created.name);
    return created;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategoryInFirestore(category: Category): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await deleteDoc(doc(db, 'categories', category.id));
    await logStudioActivity('Deleted category', 'category', category.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertArticleInFirestore(
  input: Omit<Article, 'id' | 'updatedAt'> & { id?: string },
): Promise<Article> {
  const articleId = input.id || `art-${Date.now().toString(36)}`;
  const path = `articles/${articleId}`;
  const record: Article = stripUndefined({
    ...input,
    id: articleId,
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'articles', articleId), record);
    await logStudioActivity(input.id ? 'Updated journal article' : 'Created journal article', 'article', record.title);
    return record;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteArticleInFirestore(article: Article): Promise<void> {
  const path = `articles/${article.id}`;
  try {
    await deleteDoc(doc(db, 'articles', article.id));
    await logStudioActivity('Deleted journal article', 'article', article.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertBookInFirestore(
  input: Omit<Book, 'id' | 'updatedAt'> & { id?: string },
): Promise<Book> {
  const bookId = input.id || `book-${Date.now().toString(36)}`;
  const path = `books/${bookId}`;
  const record: Book = stripUndefined({
    ...input,
    id: bookId,
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'books', bookId), record);
    await logStudioActivity(input.id ? 'Updated digital book' : 'Created digital book', 'book', record.title);
    return record;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteBookInFirestore(book: Book): Promise<void> {
  const path = `books/${book.id}`;
  try {
    await deleteDoc(doc(db, 'books', book.id));
    await logStudioActivity('Deleted digital book', 'book', book.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateSiteSettingsInFirestore(
  current: SiteSettings,
  patch: Partial<SiteSettings>,
  departments?: Department[],
): Promise<SiteSettings> {
  const nextSettings: SiteSettings = stripUndefined({
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
    updatedByUid: auth.currentUser?.uid || 'system',
  });

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'siteSettings', 'main'), nextSettings);
    if (patch.visibleDepartmentIds && departments) {
      for (const dept of departments) {
        const nextVisible = patch.visibleDepartmentIds.includes(dept.id);
        if (dept.visible !== nextVisible) {
          batch.update(doc(db, 'departments', dept.id), {
            visible: nextVisible,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
    await batch.commit();
    await logStudioActivity('Updated studio configuration', 'settings', 'Site Settings');
    return nextSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function addAdminMemberInFirestore(input: {
  uid: string;
  email: string;
  displayName: string;
  role: 'Studio Director' | 'Studio Admin';
}): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('Authentication required.');
  const path = `admins/${input.uid}`;
  try {
    await setDoc(doc(db, 'admins', input.uid), {
      uid: input.uid.trim(),
      email: input.email.trim().toLowerCase(),
      displayName: input.displayName.trim(),
      role: input.role,
      addedByUid: currentUid,
      createdAt: serverTimestamp(),
    });
    await logStudioActivity('Granted Control Room access', 'admin', input.email.trim());
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminMemberInFirestore(member: AdminMember): Promise<void> {
  const path = `admins/${member.uid}`;
  try {
    await deleteDoc(doc(db, 'admins', member.uid));
    await logStudioActivity('Revoked Control Room access', 'admin', member.email);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function isDepartmentId(id: string): id is DepartmentId {
  return ['web', 'apps', 'games', 'digital-art', '3d', 'ar', 'books', 'ai'].includes(id);
}
