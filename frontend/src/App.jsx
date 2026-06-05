import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ApplyLeavePage from './pages/ApplyLeavePage';
import MyLeavesPage from './pages/MyLeavesPage';
import ApprovalsPage from './pages/ApprovalsPage';
import ReportsPage from './pages/ReportsPage';
import EmployeesPage from './pages/EmployeesPage';
import DepartmentsPage from './pages/DepartmentsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { borderRadius: '12px', fontSize: '14px' },
          }}
        />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          } />

          <Route path="/leaves/apply" element={
            <ProtectedRoute roles={['employee', 'manager', 'hr']}>
              <ApplyLeavePage />
            </ProtectedRoute>
          } />

          <Route path="/leaves/my" element={
            <ProtectedRoute>
              <MyLeavesPage />
            </ProtectedRoute>
          } />

          <Route path="/leaves/approvals" element={
            <ProtectedRoute roles={['manager', 'admin']}>
              <ApprovalsPage isHR={false} />
            </ProtectedRoute>
          } />

          <Route path="/leaves/hr-approvals" element={
            <ProtectedRoute roles={['hr', 'admin']}>
              <ApprovalsPage isHR={true} />
            </ProtectedRoute>
          } />

          <Route path="/employees" element={
            <ProtectedRoute roles={['admin', 'hr']}>
              <EmployeesPage />
            </ProtectedRoute>
          } />

          <Route path="/reports" element={
            <ProtectedRoute roles={['admin', 'hr']}>
              <ReportsPage />
            </ProtectedRoute>
          } />

          <Route path="/departments" element={
            <ProtectedRoute roles={['admin', 'hr']}>
              <DepartmentsPage />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
