import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import FindIdPage from './pages/FindIdPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/layout/Layout'
import DashboardPage from './pages/DashboardPage'
import AccountsPage from './pages/AccountsPage'
import TransactionListPage from './pages/TransactionListPage'
import TransactionFormPage from './pages/TransactionFormPage'
import BudgetsPage from './pages/BudgetsPage'
import StatisticsPage from './pages/StatisticsPage'
import SettingsPage from './pages/SettingsPage'
import RecurringPage from './pages/RecurringPage'
import GoalsPage from './pages/GoalsPage'
import CsvImportPage from './pages/CsvImportPage'
import KakaoCallbackPage from './pages/KakaoCallbackPage'
import NetWorthPage from './pages/NetWorthPage'

function App() {
  const { checkAuth } = useAuthStore()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/find-id" element={<FindIdPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/callback/kakao" element={<KakaoCallbackPage />} />

        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <Layout>
                <Routes>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/accounts" element={<AccountsPage />} />
                  <Route path="/transactions" element={<TransactionListPage />} />
                  <Route path="/transactions/new" element={<TransactionFormPage />} />
                  <Route path="/transactions/:id" element={<TransactionFormPage />} />
                  <Route path="/budgets" element={<BudgetsPage />} />
                  <Route path="/statistics" element={<StatisticsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/recurring" element={<RecurringPage />} />
                  <Route path="/goals" element={<GoalsPage />} />
                  <Route path="/import" element={<CsvImportPage />} />
                  <Route path="/net-worth" element={<NetWorthPage />} />
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  )
}

export default App
