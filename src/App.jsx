import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { OrgProvider } from './context/OrgContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';

import Landing from './pages/Landing.jsx';
import SignIn from './pages/auth/SignIn.jsx';
import SignUp from './pages/auth/SignUp.jsx';
import VerifyEmail from './pages/auth/VerifyEmail.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';
import AuthCallback from './pages/auth/AuthCallback.jsx';

import Dashboard from './pages/Dashboard.jsx';
import Customers from './pages/Customers.jsx';
import CustomerProfile from './pages/CustomerProfile.jsx';
import Loans from './pages/Loans.jsx';
import LoanNew from './pages/LoanNew.jsx';
import LoanDetail from './pages/LoanDetail.jsx';
import Repayments from './pages/Repayments.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';

import Verifications from './pages/admin/Verifications.jsx';
import PlatformSettings from './pages/admin/PlatformSettings.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrgProvider>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/app" element={<Dashboard />} />
              <Route path="/app/customers" element={<Customers />} />
              <Route path="/app/customers/:id" element={<CustomerProfile />} />
              <Route path="/app/loans" element={<Loans />} />
              <Route path="/app/loans/new" element={<LoanNew />} />
              <Route path="/app/loans/:id" element={<LoanDetail />} />
              <Route path="/app/repayments" element={<Repayments />} />
              <Route path="/app/reports" element={<Reports />} />
              <Route path="/app/settings/*" element={<Settings />} />
            </Route>

            <Route path="/admin" element={<ProtectedRoute><Verifications /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute><PlatformSettings /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </OrgProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}