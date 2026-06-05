import React from 'react';
import { Layout } from '../components/layout/Layout';
import { StatCard, Card, Loader, Table, StatusBadge } from '../components/common';
import { useDashboard, useLeaveBalance, useLeave } from '../hooks';
import { useAuth } from '../context/AuthContext';
import {
  Users, CalendarDays, CheckCircle, Clock, XCircle,
  TrendingUp, Calendar, BarChart3
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { analyticsAPI } from '../services/api';
import { useEffect, useState } from 'react';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const { stats, loading } = useDashboard();
  const { balance } = useLeaveBalance();
  const [trend, setTrend] = useState([]);
  const [recentLeaves, setRecentLeaves] = useState([]);

  useEffect(() => {
    analyticsAPI.getMonthlyTrend().then(r => setTrend(r.data || [])).catch(() => {});
    if (hasRole('manager', 'hr', 'admin')) {
      import('../services/api').then(({ leavesAPI }) => {
        leavesAPI.getAllLeaves({ limit: 5 }).then(r => setRecentLeaves(r.data?.data || [])).catch(() => {});
      });
    }
  }, [hasRole]);

  if (loading) return <Layout title="Dashboard"><Loader /></Layout>;

  const leaveStats = stats?.leaves || {};
  const userStats = stats?.users || {};

  const pieData = [
    { name: 'Approved', value: parseInt(leaveStats.approved) || 0 },
    { name: 'Pending', value: parseInt(leaveStats.pending) || 0 },
    { name: 'Rejected', value: parseInt(leaveStats.rejected) || 0 },
  ].filter(d => d.value > 0);

  return (
    <Layout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white">
          <h2 className="text-xl font-bold">Welcome back, {user?.name}! 👋</h2>
          <p className="text-indigo-200 mt-1 text-sm">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {hasRole('admin', 'hr') && (
            <>
              <StatCard title="Total Employees" value={userStats.employees} icon={Users} color="blue" />
              <StatCard title="Departments" value={stats?.departments} icon={BarChart3} color="purple" />
            </>
          )}
          <StatCard title="Total Leaves" value={leaveStats.total} icon={CalendarDays} color="indigo" />
          <StatCard title="Pending" value={leaveStats.pending} icon={Clock} color="amber" />
          <StatCard title="Approved" value={leaveStats.approved} icon={CheckCircle} color="green" />
          <StatCard title="Rejected" value={leaveStats.rejected || leaveStats.hr_rejected || 0} icon={XCircle} color="red" />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly trend */}
          {trend.length > 0 && (
            <Card title="Monthly Leave Trend" className="lg:col-span-2">
              <div className="p-4">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="approved" name="Approved" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="rejected" name="Rejected" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Status distribution */}
          {pieData.length > 0 && (
            <Card title="Leave Status Distribution">
              <div className="p-4">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" paddingAngle={4}>
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>

        {/* Leave balance */}
        {balance.length > 0 && (
          <Card title="My Leave Balance">
            <div className="p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {balance.map(b => (
                <div key={b.id} className="text-center p-3 bg-gray-50 rounded-xl">
                  <div className="text-2xl font-bold text-indigo-600">{b.available_days}</div>
                  <div className="text-xs text-gray-500 mt-1 leading-tight">{b.leave_name}</div>
                  <div className="text-xs text-gray-400 mt-1">{b.used_days}/{b.total_days} used</div>
                  <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all"
                      style={{ width: `${(b.used_days / b.total_days) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Recent leaves for managers/HR */}
        {recentLeaves.length > 0 && (
          <Card title="Recent Leave Requests">
            <Table
              columns={[
                { header: 'Employee', render: r => r.employee_name },
                { header: 'Leave Type', render: r => r.leave_name },
                { header: 'From', render: r => new Date(r.from_date).toLocaleDateString() },
                { header: 'To', render: r => new Date(r.to_date).toLocaleDateString() },
                { header: 'Days', key: 'total_days' },
                { header: 'Status', render: r => <StatusBadge status={r.status} /> },
              ]}
              data={recentLeaves}
            />
          </Card>
        )}
      </div>
    </Layout>
  );
}
