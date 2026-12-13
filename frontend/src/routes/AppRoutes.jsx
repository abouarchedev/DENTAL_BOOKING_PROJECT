import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import PublicLayout from '../layouts/PublicLayout'
import ProtectedRoute from './ProtectedRoute'
import HomePage from '../pages/public/HomePage'
import Loader from '../components/common/Loader'

const StaffSession = lazy(() => import('./StaffSession'))
const BookingPage = lazy(() => import('../pages/public/BookingPage'))
const CareCatalogPage = lazy(() => import('../pages/public/CareCatalogPage'))
const BookingConfirmationPage = lazy(() => import('../pages/public/BookingConfirmationPage'))
const LookupAppointmentPage = lazy(() => import('../pages/public/LookupAppointmentPage'))
const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const DashboardLayout = lazy(() => import('../layouts/DashboardLayout'))
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'))
const AppointmentsPage = lazy(() => import('../pages/admin/AppointmentsPage'))
const AppointmentRequestsPage = lazy(() => import('../pages/admin/AppointmentRequestsPage'))
const PatientsPage = lazy(() => import('../pages/admin/PatientsPage'))
const ServicesPage = lazy(() => import('../pages/admin/ServicesPage'))
const ScheduleSettingsPage = lazy(() => import('../pages/admin/ScheduleSettingsPage'))
const PlanningPage = lazy(() => import('../pages/admin/PlanningPage'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader label="Chargement de la page…" />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="soins" element={<CareCatalogPage />} />
          <Route path="booking" element={<BookingPage />} />
          <Route path="booking-confirmation" element={<BookingConfirmationPage />} />
          <Route path="lookup" element={<LookupAppointmentPage />} />
        </Route>
        <Route element={<StaffSession />}>
          <Route path="login" element={<LoginPage />} />
          <Route element={<ProtectedRoute roles={['dentist', 'secretary']} />}>
            <Route path="admin" element={<DashboardLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route element={<ProtectedRoute roles={['secretary']} forbiddenRedirect="/admin" />}>
                <Route path="appointment-requests" element={<AppointmentRequestsPage />} />
              </Route>
              <Route path="patients" element={<PatientsPage />} />
              <Route element={<ProtectedRoute roles={['dentist']} forbiddenRedirect="/admin" />}>
                <Route path="services" element={<ServicesPage />} />
                <Route path="schedule-settings" element={<ScheduleSettingsPage />} />
              </Route>
              <Route path="planning" element={<PlanningPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
