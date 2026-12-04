import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { studioRepo } from '../services/studioRepository';
import { AdminUser, StudioDatabase } from '../types/studio';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface StudioContextValue {
  db: StudioDatabase;
  adminUser: AdminUser | null;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  refreshDb: () => void;
  loginDemoAdmin: (email: string) => void;
  logoutDemoAdmin: () => void;
  resetDemoData: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<StudioDatabase>(() => studioRepo.loadDatabase());
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() =>
    studioRepo.getDemoAdminSession(),
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const refreshDb = useCallback(() => {
    setDb(studioRepo.loadDatabase());
  }, []);

  useEffect(() => {
    return studioRepo.subscribe(() => {
      setDb(studioRepo.loadDatabase());
    });
  }, []);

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

  const loginDemoAdmin = useCallback(
    (email: string) => {
      const session = studioRepo.startDemoAdminSession(email);
      setAdminUser(session);
      pushToast({
        tone: 'info',
        title: 'Demo Control Room Active',
        description: `Signed in as ${session.displayName}. Changes persist locally in this browser.`,
      });
    },
    [pushToast],
  );

  const logoutDemoAdmin = useCallback(() => {
    studioRepo.clearDemoAdminSession();
    setAdminUser(null);
    pushToast({
      tone: 'info',
      title: 'Signed out',
      description: 'Demo Control Room session cleared.',
    });
  }, [pushToast]);

  const resetDemoData = useCallback(() => {
    studioRepo.resetDemoData();
    pushToast({
      tone: 'success',
      title: 'Demo workspace restored',
      description: 'All demonstration projects, assets, articles, and settings were reset.',
    });
  }, [pushToast]);

  return (
    <StudioContext.Provider
      value={{
        db,
        adminUser,
        toasts,
        pushToast,
        dismissToast,
        refreshDb,
        loginDemoAdmin,
        logoutDemoAdmin,
        resetDemoData,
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
