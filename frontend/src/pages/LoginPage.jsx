import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, Input } from '../components/common';
import toast from 'react-hot-toast';

const DEMO_ACCOUNTS = [
  { email: 'admin@company.com', role: 'Admin', color: 'bg-purple-100 text-purple-700' },
  { email: 'hr@company.com', role: 'HR', color: 'bg-pink-100 text-pink-700' },
  { email: 'manager@company.com', role: 'Manager', color: 'bg-blue-100 text-blue-700' },
  { email: 'employee@company.com', role: 'Employee', color: 'bg-green-100 text-green-700' },
];

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email required';
    if (!form.password) e.password = 'Password required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      setErrors({ general: err.message || 'Login failed' });
    }
  };

  const fillDemo = (email) => {
    setForm({ email, password: 'Password@123' });
    setErrors({});
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-2xl mb-4 shadow-lg">
            <span className="text-white text-2xl font-black">LF</span>
          </div>
          <h1 className="text-3xl font-bold text-white">LeaveFlow</h1>
          <p className="text-slate-400 mt-1 text-sm">Enterprise Leave Management System</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Sign in to your account</h2>

          {errors.general && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              error={errors.email}
              placeholder="you@company.com"
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              error={errors.password}
              placeholder="••••••••"
              autoComplete="current-password"
            />
            <Button type="submit" loading={loading} className="w-full justify-center" size="lg">
              Sign In
            </Button>
          </form>

          {/* Demo accounts */}
          <div className="mt-6">
            <p className="text-xs text-gray-400 text-center mb-3">— Quick access (demo accounts) —</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(acc => (
                <button
                  key={acc.email}
                  onClick={() => fillDemo(acc.email)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-all hover:scale-105 ${acc.color}`}
                >
                  {acc.role}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 text-center mt-2">Password: <code className="bg-gray-100 px-1.5 py-0.5 rounded">Password@123</code></p>
          </div>
        </div>

        <p className="text-center text-slate-500 text-xs mt-6">
          i-SOFTZONE HRMS Training Project
        </p>
      </div>
    </div>
  );
}
