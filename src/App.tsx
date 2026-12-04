/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { StudioProvider } from './context/StudioContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastViewport } from './components/ui/ToastViewport';
import { PublicShell } from './components/layout/PublicShell';
import { PageTransition } from './components/motion/StudioMotionPrimitives';

import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { WorksPage } from './pages/public/WorksPage';
import { ProjectDetailPage } from './pages/public/ProjectDetailPage';
import { StudioPage } from './pages/public/StudioPage';
import { DepartmentPage } from './pages/public/DepartmentPage';
import { AssetLibraryPage } from './pages/public/AssetLibraryPage';
import { PlaygroundPage } from './pages/public/PlaygroundPage';
import { JournalPage } from './pages/public/JournalPage';
import { ArticleDetailPage } from './pages/public/ArticleDetailPage';
import { ContactPage } from './pages/public/ContactPage';
import { PayPage } from './pages/public/PayPage';
import { NotFoundPage } from './pages/public/NotFoundPage';

import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminProjectsPage } from './pages/admin/AdminProjectsPage';
import { AdminProjectEditorPage } from './pages/admin/AdminProjectEditorPage';
import { AdminAssetsPage } from './pages/admin/AdminAssetsPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminPublicationsPage } from './pages/admin/AdminPublicationsPage';
import { AdminHomepagePage } from './pages/admin/AdminHomepagePage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicLayout() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <PublicShell>
      <AnimatePresence mode="wait">
        <PageTransition key={location.pathname}>
          <ErrorBoundary key={location.pathname}>{outlet}</ErrorBoundary>
        </PageTransition>
      </AnimatePresence>
    </PublicShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary fallbackTitle="Ryt_Nao application encountered an error">
      <StudioProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public Exhibition & Laboratory Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/works" element={<WorksPage />} />
              <Route path="/works/:slug" element={<ProjectDetailPage />} />
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/studio/web" element={<DepartmentPage departmentId="web" />} />
              <Route path="/studio/apps" element={<DepartmentPage departmentId="apps" />} />
              <Route path="/studio/games" element={<DepartmentPage departmentId="games" />} />
              <Route
                path="/studio/digital-art"
                element={<DepartmentPage departmentId="digital-art" />}
              />
              <Route path="/studio/art" element={<Navigate to="/studio/digital-art" replace />} />
              <Route path="/studio/3d" element={<DepartmentPage departmentId="3d" />} />
              <Route path="/studio/ar" element={<DepartmentPage departmentId="ar" />} />
              <Route path="/studio/books" element={<DepartmentPage departmentId="books" />} />
              <Route path="/studio/ai" element={<DepartmentPage departmentId="ai" />} />
              <Route path="/studio/assets" element={<AssetLibraryPage />} />
              <Route path="/playground" element={<PlaygroundPage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/journal/:slug" element={<ArticleDetailPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/pay" element={<PayPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Private Control Room (Firebase Google Authenticated) */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
            <Route path="/admin/payments" element={<AdminPaymentsPage />} />
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/projects/new" element={<AdminProjectEditorPage />} />
            <Route path="/admin/projects/:id/edit" element={<AdminProjectEditorPage />} />
            <Route path="/admin/assets" element={<AdminAssetsPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/publications" element={<AdminPublicationsPage />} />
            <Route path="/admin/homepage" element={<AdminHomepagePage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
          </Routes>
          <ToastViewport />
        </BrowserRouter>
      </StudioProvider>
    </ErrorBoundary>
  );
}
