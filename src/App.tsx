/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { StudioProvider } from './context/StudioContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastViewport } from './components/ui/ToastViewport';
import { PublicShell } from './components/layout/PublicShell';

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
import { NotFoundPage } from './pages/public/NotFoundPage';

import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminEnquiriesPage } from './pages/admin/AdminEnquiriesPage';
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

function PublicRoute({ children }: { children: React.ReactNode }) {
  return (
    <PublicShell>
      <ErrorBoundary>{children}</ErrorBoundary>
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
            <Route
              path="/"
              element={
                <PublicRoute>
                  <HomePage />
                </PublicRoute>
              }
            />
            <Route
              path="/about"
              element={
                <PublicRoute>
                  <AboutPage />
                </PublicRoute>
              }
            />
            <Route
              path="/works"
              element={
                <PublicRoute>
                  <WorksPage />
                </PublicRoute>
              }
            />
            <Route
              path="/works/:slug"
              element={
                <PublicRoute>
                  <ProjectDetailPage />
                </PublicRoute>
              }
            />
            <Route
              path="/studio"
              element={
                <PublicRoute>
                  <StudioPage />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/web"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="web" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/apps"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="apps" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/games"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="games" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/digital-art"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="digital-art" />
                </PublicRoute>
              }
            />
            <Route path="/studio/art" element={<Navigate to="/studio/digital-art" replace />} />
            <Route
              path="/studio/3d"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="3d" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/ar"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="ar" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/books"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="books" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/ai"
              element={
                <PublicRoute>
                  <DepartmentPage departmentId="ai" />
                </PublicRoute>
              }
            />
            <Route
              path="/studio/assets"
              element={
                <PublicRoute>
                  <AssetLibraryPage />
                </PublicRoute>
              }
            />
            <Route
              path="/playground"
              element={
                <PublicRoute>
                  <PlaygroundPage />
                </PublicRoute>
              }
            />
            <Route
              path="/journal"
              element={
                <PublicRoute>
                  <JournalPage />
                </PublicRoute>
              }
            />
            <Route
              path="/journal/:slug"
              element={
                <PublicRoute>
                  <ArticleDetailPage />
                </PublicRoute>
              }
            />
            <Route
              path="/contact"
              element={
                <PublicRoute>
                  <ContactPage />
                </PublicRoute>
              }
            />

            {/* Private Control Room (Firebase Google Authenticated) */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/projects/new" element={<AdminProjectEditorPage />} />
            <Route path="/admin/projects/:id/edit" element={<AdminProjectEditorPage />} />
            <Route path="/admin/assets" element={<AdminAssetsPage />} />
            <Route path="/admin/categories" element={<AdminCategoriesPage />} />
            <Route path="/admin/publications" element={<AdminPublicationsPage />} />
            <Route path="/admin/homepage" element={<AdminHomepagePage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />

            {/* Fallback 404 */}
            <Route
              path="*"
              element={
                <PublicRoute>
                  <NotFoundPage />
                </PublicRoute>
              }
            />
          </Routes>
          <ToastViewport />
        </BrowserRouter>
      </StudioProvider>
    </ErrorBoundary>
  );
}
