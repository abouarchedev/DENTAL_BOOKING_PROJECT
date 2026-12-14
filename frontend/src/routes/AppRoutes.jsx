import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import PublicLayout from '../layouts/PublicLayout'
import ProtectedRoute from './ProtectedRoute'
import HomePage from '../pages/public/HomePage'
import Loader from '../components/common/Loader'

const StaffSession = lazy(() => import('./StaffSession'))
const BookingPage = lazy(() => import('../pages/public/BookingPage'))
const CareCatalogPage = lazy(() => import('../pages/public/CareCatalogPage'))
const ServiceDetailPage = lazy(() => import('../pages/public/ServiceDetailPage'))
const ClinicPage = lazy(() => import('../pages/public/ClinicPage'))
const DentistsPage = lazy(() => import('../pages/public/DentistsPage'))
const BookingConfirmationPage = lazy(() => import('../pages/public/BookingConfirmationPage'))
const LookupAppointmentPage = lazy(() => import('../pages/public/LookupAppointmentPage'))
const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'))
const PatientPage = lazy(() => import('../pages/auth/PatientPage'))
const PasswordPage = lazy(() => import('../pages/auth/PasswordPage'))
const ProfilePage = lazy(() => import('../pages/auth/ProfilePage'))
const RouteMessage = lazy(() => import('../pages/public/RouteMessage'))
const DashboardLayout = lazy(() => import('../layouts/DashboardLayout'))
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'))
const AppointmentsPage = lazy(() => import('../pages/admin/AppointmentsPage'))
const AppointmentRequestsPage = lazy(() => import('../pages/admin/AppointmentRequestsPage'))
const PatientsPage = lazy(() => import('../pages/admin/PatientsPage'))
const ServicesPage = lazy(() => import('../pages/admin/ServicesPage'))
const StaffAccountsPage = lazy(() => import('../pages/admin/StaffAccountsPage'))
const ScheduleSettingsPage = lazy(() => import('../pages/admin/ScheduleSettingsPage'))
const PlanningPage = lazy(() => import('../pages/admin/PlanningPage'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader label="Chargement de la page…" />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="soins" element={<CareCatalogPage />} />
          <Route path="soins/:serviceId" element={<ServiceDetailPage />} />
          <Route path="cabinet" element={<ClinicPage screen="about" />} />
          <Route path="dentistes" element={<DentistsPage />} />
          <Route path="dentistes/:dentistId" element={<DentistsPage />} />
          <Route path="contact" element={<ClinicPage screen="contact" />} />
          <Route path="confidentialite" element={<ClinicPage screen="privacy" />} />
          <Route path="conditions" element={<ClinicPage screen="terms" />} />
          <Route path="booking" element={<BookingPage />} />
          <Route path="booking-confirmation" element={<BookingConfirmationPage />} />
          <Route path="lookup" element={<LookupAppointmentPage />} />
          <Route path="unauthorized" element={<RouteMessage forbidden />} />
          <Route path="*" element={<RouteMessage />} />
        </Route>
        <Route element={<StaffSession />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<PasswordPage />} />
          <Route path="reset-password" element={<PasswordPage key="reset" reset />} />
          <Route element={<ProtectedRoute />}>
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['patient']} />}>
            <Route path="patient" element={<PatientPage />} />
          </Route>
          <Route element={<ProtectedRoute roles={['dentist', 'secretary', 'admin']} />}>
            <Route path="admin" element={<DashboardLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route element={<ProtectedRoute roles={['secretary', 'admin']} forbiddenRedirect="/admin" />}>
                <Route path="appointment-requests" element={<AppointmentRequestsPage />} />
              </Route>
              <Route path="patients" element={<PatientsPage />} />
              <Route element={<ProtectedRoute roles={['dentist', 'admin']} forbiddenRedirect="/admin" />}>
                <Route path="services" element={<ServicesPage />} />
                <Route path="schedule-settings" element={<ScheduleSettingsPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="users" element={<StaffAccountsPage />} />
              </Route>
              <Route path="planning" element={<PlanningPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
