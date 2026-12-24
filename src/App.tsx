import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RouteLoadingFallback } from './components/RouteLoadingFallback'
import { SessionWatcher } from './components/SessionWatcher'
import { StudentProtectedRoute } from './components/StudentProtectedRoute'

const BillingPage = lazy(() =>
  import('./pages/BillingPage').then((m) => ({ default: m.BillingPage })),
)
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
)
const GovernancePage = lazy(() =>
  import('./pages/GovernancePage').then((m) => ({ default: m.GovernancePage })),
)
const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
)
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegistrationWizardPage = lazy(() =>
  import('./pages/RegistrationWizardPage').then((m) => ({ default: m.RegistrationWizardPage })),
)
const ReportsPage = lazy(() =>
  import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
)
const SchedulePage = lazy(() =>
  import('./pages/SchedulePage').then((m) => ({ default: m.SchedulePage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
const StudentDetailPage = lazy(() =>
  import('./pages/StudentDetailPage').then((m) => ({ default: m.StudentDetailPage })),
)
const StudentPortalLoginPage = lazy(() =>
  import('./pages/StudentPortalLoginPage').then((m) => ({ default: m.StudentPortalLoginPage })),
)
const StudentPortalPage = lazy(() =>
  import('./pages/StudentPortalPage').then((m) => ({ default: m.StudentPortalPage })),
)
const StudentsListPage = lazy(() =>
  import('./pages/StudentsListPage').then((m) => ({ default: m.StudentsListPage })),
)
const TeamManagementPage = lazy(() =>
  import('./pages/TeamManagementPage').then((m) => ({ default: m.TeamManagementPage })),
)

export default function App() {
  return (
    <>
      <SessionWatcher />
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/cadastro" element={<RegistrationWizardPage />} />
          <Route path="/aluno/acesso" element={<StudentPortalLoginPage />} />
          <Route
            path="/aluno"
            element={
              <StudentProtectedRoute>
                <StudentPortalPage />
              </StudentProtectedRoute>
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
          <Route
            path="/painel"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/alunos"
            element={
              <ProtectedRoute>
                <StudentsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/alunos/:id"
            element={
              <ProtectedRoute>
                <StudentDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agenda"
            element={
              <ProtectedRoute>
                <SchedulePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financeiro"
            element={
              <ProtectedRoute requireAdmin>
                <BillingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/relatorios"
            element={
              <ProtectedRoute requireAdmin>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/equipe"
            element={
              <ProtectedRoute requireAdmin>
                <TeamManagementPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/governanca"
            element={
              <ProtectedRoute requireAdmin>
                <GovernancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes"
            element={
              <ProtectedRoute requireAdmin>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
