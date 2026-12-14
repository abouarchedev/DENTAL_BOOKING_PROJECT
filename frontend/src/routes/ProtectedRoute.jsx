import { Navigate, Outlet } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

export default function ProtectedRoute({ roles, forbiddenRedirect = '/unauthorized' }) {
  const { user, isAuthenticated, loading } = useAuth()

  if (loading) return <p role="status">Chargement de la session…</p>
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (roles?.length && !roles.includes(user.role)) return <Navigate to={forbiddenRedirect} replace />

  return <Outlet />
}
