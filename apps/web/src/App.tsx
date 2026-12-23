import { Navigate, Route, Routes } from 'react-router-dom';
import AdminHome from './features/admin/AdminHome';
import AuditPage from './features/admin/AuditPage';
import UsersPage from './features/admin/UsersPage';
import LoginPage from './features/auth/LoginPage';
import AppHome from './features/projects/AppHome';
import ProjectDetailPage from './features/projects/ProjectDetailPage';
import ProjectsListPage from './features/projects/ProjectsListPage';
import { NAV } from './layouts/navigation';
import { Shell } from './layouts/Shell';
import { homeOf, surfaceOf, type Role } from './lib/roles';
import { useSession } from './lib/session';
import { Forbidden, InConstruction, NotFound } from './pages/Misc';

/** Cada superficie solo abre para sus roles; el resto ve 403. La API vuelve a validar siempre. */
function Guard({ surface, roles }: { surface: 'admin' | 'app'; roles?: Role[] }) {
  const { user } = useSession();
  if (!user) return <Navigate to="/login" replace />;
  if (surfaceOf(user.role) !== surface) return <Forbidden />;
  if (roles && !roles.includes(user.role)) return <Forbidden />;
  return <Shell items={NAV[user.role]} surface={surface === 'admin' ? 'BackOffice' : 'PWA'} />;
}

function Root() {
  const { user } = useSession();
  return <Navigate to={user ? homeOf(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Root />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin" element={<Guard surface="admin" />}>
        <Route index element={<AdminHome />} />
        <Route path="usuarios" element={<Gate roles={['SUPER_ADMIN']}><UsersPage /></Gate>} />
        <Route path="auditoria" element={<Gate roles={['SUPER_ADMIN']}><AuditPage /></Gate>} />
        <Route path="*" element={<InConstruction />} />
      </Route>
      <Route path="/app" element={<Guard surface="app" />}>
        <Route index element={<AppHome />} />
        <Route path="proyectos" element={<ProjectsListPage />} />
        <Route path="proyectos/:id" element={<ProjectDetailPage />} />
        <Route path="*" element={<InConstruction />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function Gate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useSession();
  return user && roles.includes(user.role) ? <>{children}</> : <Forbidden />;
}
