import { ReactNode, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SessionProvider, useSession } from './context/SessionContext';
import { canRoleAccessPath, getDefaultPathForRole } from './config/navigation';
import { ROLE_SURFACE } from './types';
import { AdminShell } from './components/layout/AdminShell';
import { PwaShell } from './components/layout/PwaShell';
import { LoginPage } from './pages/auth/LoginPage';
import { ForbiddenPage } from './pages/ModulePendingPage';
import { ProfilePage } from './pages/shared/ProfilePage';
import { SuperAdminHomePage } from './pages/admin/SuperAdminHomePage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';
import { AdminSecurityPage } from './pages/admin/AdminSecurityPage';
import { AdminConfigPage } from './pages/admin/AdminConfigPage';
import { AdminIntegrationsPage } from './pages/admin/AdminIntegrationsPage';
import { AdminChangesPage } from './pages/admin/AdminChangesPage';
import { SupportHomePage } from './pages/admin/support/SupportHomePage';
import { SupportTicketsPage } from './pages/admin/support/SupportTicketsPage';
import { SupportTicketDetailPage } from './pages/admin/support/SupportTicketDetailPage';
import { SupportSavedRepliesPage } from './pages/admin/support/SupportSavedRepliesPage';
import { SupportHealthPage } from './pages/admin/support/SupportHealthPage';
import { SupportMetricsPage } from './pages/admin/support/SupportMetricsPage';
import { SupportGuidesPage } from './pages/admin/support/SupportGuidesPage';
import { SupportConfigPage } from './pages/admin/support/SupportConfigPage';
import { HeadHomePage } from './pages/app/head/HeadHomePage';
import { HeadProjectsPage } from './pages/app/head/HeadProjectsPage';
import { HeadProjectDetailPage } from './pages/app/head/HeadProjectDetailPage';
import { HeadReviewPage } from './pages/app/head/HeadReviewPage';
import { HeadCatalogPage } from './pages/app/head/HeadCatalogPage';
import { HeadTrackingPage } from './pages/app/head/HeadTrackingPage';
import { HeadReportsPage } from './pages/app/head/HeadReportsPage';
import { EngineerHomePage } from './pages/app/engineer/EngineerHomePage';
import { EngineerProjectsPage } from './pages/app/engineer/EngineerProjectsPage';
import { EngineerProjectDetailPage } from './pages/app/engineer/EngineerProjectDetailPage';
import { EngineerUploadPage } from './pages/app/engineer/EngineerUploadPage';
import { DocumentDetailPage } from './pages/app/shared/DocumentDetailPage';
import { SearchPage } from './pages/app/shared/SearchPage';
import { NoticesPage } from './pages/app/shared/NoticesPage';
import { ReportProblemPage } from './pages/app/shared/ReportProblemPage';
import { MyTicketsPage } from './pages/app/shared/MyTicketsPage';
import { GuidesNewsPage } from './pages/app/shared/GuidesNewsPage';
import {
  ServiceNoticeBanner,
  getActiveServiceBanner,
  subscribeServiceBanner,
} from './api/supportOps';

function GlobalServiceBanner() {
  const [banner, setBanner] = useState<ServiceNoticeBanner | null>(() => getActiveServiceBanner());

  useEffect(() => {
    return subscribeServiceBanner(setBanner);
  }, []);

  if (!banner) return null;

  return (
    <div
      role="status"
      className="w-full bg-warn-surface border-b border-warn-line px-4 py-2 text-xs sm:text-sm text-warn flex items-center justify-center gap-2"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="font-medium text-center">{banner.text}</span>
    </div>
  );
}

function AdminHomeRoute() {
  const { session } = useSession();
  if (session?.user.role === 'SUPER_ADMIN') {
    return <SuperAdminHomePage />;
  }
  return <SupportHomePage />;
}

function AdminConfigRoute() {
  const { session } = useSession();
  if (session?.user.role === 'SUPER_ADMIN') {
    return <AdminConfigPage />;
  }
  return <SupportConfigPage />;
}

function AppHomeRoute() {
  const { session } = useSession();
  if (session?.user.role === 'HEAD') {
    return <HeadHomePage />;
  }
  return <EngineerHomePage />;
}

function AppProjectsRoute() {
  const { session } = useSession();
  if (session?.user.role === 'HEAD') {
    return <HeadProjectsPage />;
  }
  return <EngineerProjectsPage />;
}

function AppProjectDetailRoute() {
  const { session } = useSession();
  if (session?.user.role === 'HEAD') {
    return <HeadProjectDetailPage />;
  }
  return <EngineerProjectDetailPage />;
}

function AppUploadRoute() {
  const { session } = useSession();
  if (session?.user.role === 'ENGINEER') {
    return <EngineerUploadPage />;
  }
  return <ForbiddenPage />;
}

function ProtectedRoute({ path, children }: { path: string; children: ReactNode }) {
  const { session } = useSession();

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const surface = ROLE_SURFACE[session.user.role];
  const Shell = surface === 'admin' ? AdminShell : PwaShell;

  return (
    <Shell>
      {canRoleAccessPath(session.user.role, path) ? children : <ForbiddenPage />}
    </Shell>
  );
}

function PublicLoginRoute() {
  const { session } = useSession();
  if (session) {
    return <Navigate to={getDefaultPathForRole(session.user.role)} replace />;
  }
  return <LoginPage />;
}

function RootRedirect() {
  const { session } = useSession();
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultPathForRole(session.user.role)} replace />;
}

export default function App() {
  return (
    <SessionProvider>
      <div className="min-h-dvh lg:h-dvh lg:overflow-hidden overflow-x-hidden flex flex-col bg-canvas">
        <GlobalServiceBanner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<PublicLoginRoute />} />

          {/* ---- BACKOFFICE (/admin) ---- */}
          <Route path="/admin" element={<Navigate to="/admin/inicio" replace />} />
          <Route
            path="/admin/inicio"
            element={
              <ProtectedRoute path="/admin/inicio">
                <AdminHomeRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <ProtectedRoute path="/admin/usuarios">
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/auditoria"
            element={
              <ProtectedRoute path="/admin/auditoria">
                <AdminAuditPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/seguridad"
            element={
              <ProtectedRoute path="/admin/seguridad">
                <AdminSecurityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tickets"
            element={
              <ProtectedRoute path="/admin/tickets">
                <SupportTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tickets/:id"
            element={
              <ProtectedRoute path="/admin/tickets">
                <SupportTicketDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/respuestas"
            element={
              <ProtectedRoute path="/admin/respuestas">
                <SupportSavedRepliesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/guias"
            element={
              <ProtectedRoute path="/admin/guias">
                <SupportGuidesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/salud"
            element={
              <ProtectedRoute path="/admin/salud">
                <SupportHealthPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/metricas"
            element={
              <ProtectedRoute path="/admin/metricas">
                <SupportMetricsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/configuracion"
            element={
              <ProtectedRoute path="/admin/configuracion">
                <AdminConfigRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/integraciones"
            element={
              <ProtectedRoute path="/admin/integraciones">
                <AdminIntegrationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/versiones"
            element={
              <ProtectedRoute path="/admin/versiones">
                <AdminChangesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cambios"
            element={
              <ProtectedRoute path="/admin/versiones">
                <AdminChangesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/perfil"
            element={
              <ProtectedRoute path="/admin/perfil">
                <ProfilePage surface="admin" />
              </ProtectedRoute>
            }
          />

          {/* ---- PWA (/app) ---- */}
          <Route path="/app" element={<Navigate to="/app/inicio" replace />} />
          <Route
            path="/app/inicio"
            element={
              <ProtectedRoute path="/app/inicio">
                <AppHomeRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/proyectos"
            element={
              <ProtectedRoute path="/app/proyectos">
                <AppProjectsRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/proyectos/:id"
            element={
              <ProtectedRoute path="/app/proyectos">
                <AppProjectDetailRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/subir"
            element={
              <ProtectedRoute path="/app/proyectos">
                <AppUploadRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/revision"
            element={
              <ProtectedRoute path="/app/revision">
                <HeadReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/seguimiento"
            element={
              <ProtectedRoute path="/app/seguimiento">
                <HeadTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/reportes"
            element={
              <ProtectedRoute path="/app/reportes">
                <HeadReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/categorias"
            element={
              <ProtectedRoute path="/app/categorias">
                <HeadCatalogPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/documentos/:id"
            element={
              <ProtectedRoute path="/app/proyectos">
                <DocumentDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/buscar"
            element={
              <ProtectedRoute path="/app/buscar">
                <SearchPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/avisos"
            element={
              <ProtectedRoute path="/app/avisos">
                <NoticesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/reportar"
            element={
              <ProtectedRoute path="/app/reportar">
                <ReportProblemPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/tickets"
            element={
              <ProtectedRoute path="/app/reportar">
                <MyTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/guias"
            element={
              <ProtectedRoute path="/app/guias">
                <GuidesNewsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/perfil"
            element={
              <ProtectedRoute path="/app/perfil">
                <ProfilePage surface="app" />
              </ProtectedRoute>
            }
          />

            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </div>
    </SessionProvider>
  );
}
