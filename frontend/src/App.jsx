import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminClientsPage } from './pages/admin/AdminClientsPage';
import { AdminRequirementsPage } from './pages/admin/AdminRequirementsPage';
import { AdminDealsPage } from './pages/admin/AdminDealsPage';
import { AdminMilestonesPage } from './pages/admin/AdminMilestonesPage';
import { AdminInvoicesPage } from './pages/admin/AdminInvoicesPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';
import { AdminFeedbackPage } from './pages/admin/AdminFeedbackPage';
import { AdminSystemPage } from './pages/admin/AdminSystemPage';

import { ClientPortalOverview } from './pages/client/ClientPortalOverview';
import { ClientRequirementsPage } from './pages/client/ClientRequirementsPage';
import { ClientProjectsPage } from './pages/client/ClientProjectsPage';
import { ClientInvoicesPage } from './pages/client/ClientInvoicesPage';
import { ClientFeedbackPage } from './pages/client/ClientFeedbackPage';

import { DeveloperOverviewPage } from './pages/developer/DeveloperOverviewPage';
import { DeveloperTasksPage } from './pages/developer/DeveloperTasksPage';
import { DeveloperAttendancePage } from './pages/developer/DeveloperAttendancePage';

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster position="top-right" richColors theme={theme} />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
          <ThemedToaster />
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Admin Workspace */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/clients"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminClientsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/requirements"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminRequirementsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/deals"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminDealsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/milestones"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminMilestonesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/invoices"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminInvoicesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminStaffPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/feedback"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminFeedbackPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/system"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminSystemPage />
                </ProtectedRoute>
              }
            />

            {/* Client Portal */}
            <Route
              path="/portal"
              element={
                <ProtectedRoute allowedRoles={['Client']}>
                  <ClientPortalOverview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/requirements"
              element={
                <ProtectedRoute allowedRoles={['Client']}>
                  <ClientRequirementsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/projects"
              element={
                <ProtectedRoute allowedRoles={['Client']}>
                  <ClientProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/invoices"
              element={
                <ProtectedRoute allowedRoles={['Client']}>
                  <ClientInvoicesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/portal/feedback"
              element={
                <ProtectedRoute allowedRoles={['Client']}>
                  <ClientFeedbackPage />
                </ProtectedRoute>
              }
            />

            {/* Developer Workspace */}
            <Route
              path="/developer"
              element={
                <ProtectedRoute allowedRoles={['Developer']}>
                  <DeveloperOverviewPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/developer/tasks"
              element={
                <ProtectedRoute allowedRoles={['Developer']}>
                  <DeveloperTasksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/developer/attendance"
              element={
                <ProtectedRoute allowedRoles={['Developer']}>
                  <DeveloperAttendancePage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
    </MotionConfig>
  );
}
