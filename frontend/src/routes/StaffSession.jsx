import { Outlet } from 'react-router-dom'
import { AuthProvider } from '../context/AuthProvider'

export default function StaffSession() {
  return <AuthProvider><Outlet /></AuthProvider>
}
