import { useContext } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthContext } from '../shared/context/Authservice'
import AdminApp from '../admin/App'
import CashierApp from '../cashier/App'
import Login from '../auth/Login'
import FullscreenLoader from '../shared/components/FullscreenLoader'

export default function RoleRouter() {
  const auth = useContext(AuthContext)
  if (!auth) return <FullscreenLoader message="Initializing…" />

  const { isAuthenticated, role, loading } = auth

  if (loading) return <FullscreenLoader message="Checking your session…" />

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      {role === 'admin' && <Route path="/*" element={<AdminApp />} />}
      {role === 'cashier' && <Route path="/*" element={<CashierApp />} />}
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
