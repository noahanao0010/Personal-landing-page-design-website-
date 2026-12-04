import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSeedDatabase } from '../data/seed';
import { auth, googleProvider } from '../lib/firebase';
import {
  logStudioActivity,
  resolveAdminUser,
  seedCatalogToFirestore,
  subscribeStudioCollections,
} from '../services/firestoreStudioService';
import {
  ActivityLog,
  AdminMember,
  AdminUser,
  Article,
  Book,
  Category,
  ContactEnquiry,
  Department,
  DigitalAsset,
  Experiment,
  PaymentRecord,
  Project,
  SiteSettings,
  StudioDatabase,
} from '../types/studio';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface StudioContextValue {
  db: StudioDatabase;
  adminUser: AdminUser | null;
  authReady: boolean;
  authLoading: boolean;
  unauthorizedEmail: string | null;
  cloudSynced: boolean;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  signInWithGoogle: () => Promise<void>;
  logoutAdmin: () => Promise<void>;
  syncDefaultCatalog: (forceReset?: boolean) => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const baseline = useMemo(() => createSeedDatabase(), []);

  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [assets, setAssets] = useState<DigitalAsset[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [admins, setAdmins] = useState<AdminMember[]>([]);

  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const autoSeededRef = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setAdminUser(null);
        setUnauthorizedEmail(null);
        setEnquiries([]);
        setPayments([]);
        setActivityLogs([]);
        setAdmins([]);
        setAuthReady(true);
        return;
      }

      try {
        const result = await resolveAdminUser(firebaseUser);
        if (result.isAuthorized && result.adminUser) {
          setAdminUser(result.adminUser);
          setUnauthorizedEmail(null);
          if (!autoSeededRef.current) {
            autoSeededRef.current = true;
            try {
              const seeded = await seedCatalogToFirestore(false);
              if (seeded) {
                pushToast({
                  tone: 'success',
                  title: 'Firestore Catalog Initialized',
                  description: 'Default studio catalog synced to your cloud database.',
                });
              }
            } catch (seedErr) {
              console.error(seedErr);
            }
          }
        } else {
          setAdminUser(null);
          setUnauthorizedEmail(firebaseUser.email || 'Unverified Account');
          setEnquiries([]);
          setPayments([]);
          setActivityLogs([]);
          setAdmins([]);
        }
      } catch (err) {
        console.error('Auth resolution failed:', err);
        setAdminUser(null);
        setUnauthorizedEmail(firebaseUser.email || null);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubAuth();
  }, [pushToast]);

  useEffect(() => {
    if (!authReady) return;
    const isAdmin = Boolean(adminUser);
    return subscribeStudioCollections(isAdmin, {
      onSiteSettings: setSiteSettings,
      onDepartments: setDepartments,
      onProjects: setProjects,
      onAssets: setAssets,
      onArticles: setArticles,
      onBooks: setBooks,
      onExperiments: setExperiments,
      onCategories: setCategories,
      onEnquiries: isAdmin ? setEnquiries : undefined,
      onPayments: isAdmin ? setPayments : undefined,
      onActivityLogs: isAdmin ? setActivityLogs : undefined,
      onAdmins: isAdmin ? setAdmins : undefined,
    });
  }, [authReady, adminUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const result = await resolveAdminUser(cred.user);
      if (result.isAuthorized && result.adminUser) {
        await logStudioActivity(
          'Signed in to Control Room',
          'session',
          result.adminUser.email,
          result.adminUser.displayName,
        );
        pushToast({
          tone: 'success',
          title: 'Control Room Authenticated',
          description: `Signed in as ${result.adminUser.email}`,
        });
      } else {
        pushToast({
          tone: 'error',
          title: 'Access Denied',
          description: `${cred.user.email || 'This account'} is not authorized for Control Room access.`,
        });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        pushToast({
          tone: 'error',
          title: 'Authentication Error',
          description: msg,
        });
      }
    } finally {
      setAuthLoading(false);
    }
  }, [pushToast]);

  const logoutAdmin = useCallback(async () => {
    try {
      if (adminUser) {
        await logStudioActivity('Signed out of Control Room', 'session', adminUser.email);
      }
    } catch {
      // Proceed with signOut even if audit log write fails
    }
    await signOut(auth);
    setAdminUser(null);
    setUnauthorizedEmail(null);
    pushToast({
      tone: 'info',
      title: 'Signed Out',
      description: 'Firebase Control Room session ended.',
    });
  }, [adminUser, pushToast]);

  const syncDefaultCatalog = useCallback(
    async (forceReset = false) => {
      try {
        await seedCatalogToFirestore(forceReset);
        pushToast({
          tone: 'success',
          title: forceReset ? 'Catalog Restored' : 'Catalog Synced',
          description: 'Studio collections are up to date in Cloud Firestore.',
        });
      } catch (err) {
        pushToast({
          tone: 'error',
          title: 'Sync Failed',
          description: err instanceof Error ? err.message : 'Unable to write catalog to Firestore.',
        });
      }
    },
    [pushToast],
  );

  const cloudSynced = Boolean(siteSettings);

  const dbState: StudioDatabase = useMemo(() => {
    const resolvedSettings = siteSettings ?? baseline.siteSettings;
    const resolvedDepartments =
      departments.length > 0
        ? departments
        : baseline.departments.filter((d) =>
            adminUser ? true : resolvedSettings.visibleDepartmentIds.includes(d.id),
          );
    const resolvedProjects =
      projects.length > 0
        ? projects
        : baseline.projects.filter((p) => (adminUser ? true : p.status === 'published'));
    const resolvedAssets = assets.length > 0 ? assets : baseline.assets;
    const resolvedArticles =
      articles.length > 0
        ? articles
        : baseline.articles.filter((a) => (adminUser ? true : a.status === 'published'));
    const resolvedBooks =
      books.length > 0
        ? books
        : baseline.books.filter((b) => (adminUser ? true : b.status === 'published'));
    const resolvedExperiments =
      experiments.length > 0
        ? experiments
        : baseline.experiments.filter((e) => (adminUser ? true : e.status === 'published'));
    const resolvedCategories = categories.length > 0 ? categories : baseline.categories;

    return {
      siteSettings: resolvedSettings,
      departments: resolvedDepartments,
      projects: resolvedProjects,
      assets: resolvedAssets,
      articles: resolvedArticles,
      books: resolvedBooks,
      experiments: resolvedExperiments,
      categories: resolvedCategories,
      enquiries,
      payments,
      activityLogs,
      admins,
    };
  }, [
    siteSettings,
    departments,
    projects,
    assets,
    articles,
    books,
    experiments,
    categories,
    enquiries,
    payments,
    activityLogs,
    admins,
    adminUser,
    baseline,
  ]);

  return (
    <StudioContext.Provider
      value={{
        db: dbState,
        adminUser,
        authReady,
        authLoading,
        unauthorizedEmail,
        cloudSynced,
        toasts,
        pushToast,
        dismissToast,
        signInWithGoogle,
        logoutAdmin,
        syncDefaultCatalog,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
