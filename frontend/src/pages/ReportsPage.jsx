import React, { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card, Table, Loader, Select, StatCard } from '../components/common';
import { analyticsAPI } from '../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend, PieChart, Pie, Cell
} from 'recharts';
import { BarChart3, Users, TrendingUp, Award } from 'lucide-react';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function ReportsPage() {
  const [tab, setTab] = useState('department');
  const [deptReport, setDeptReport] = useState([]);
  const [empReport, setEmpReport] = useState([]);
  const [trend, setTrend] = useState([]);
  const [absentees, setAbsentees] = useState([]);
  const [balanceReport, setBalanceReport] = useState([]);
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());

  const years = Array.from({ length: 4 }, (_, i) => new Date().getFullYear() - i);

  useEffect(() => {
    setLoading(true);
    const fetches = {
      department: () => analyticsAPI.getDepartmentReport().then(r => setDeptReport(r.data || [])),
      employee: () => analyticsAPI.getEmployeeReport({ year }).then(r => setEmpReport(r.data || [])),
      trend: () => analyticsAPI.getMonthlyTrend({ year }).then(r => setTrend(r.data || [])),
      absentees: () => analyticsAPI.getTopAbsentees({ limit: 10 }).then(r => setAbsentees(r.data || [])),
      balance: () => analyticsAPI.getBalanceReport().then(r => setBalanceReport(r.data || [])),
    };
    (fetches[tab] || fetches.department)()
      .finally(() => setLoading(false));
  }, [tab, year]);

  const tabs = [
    { id: 'department', label: 'Department Report', icon: BarChart3 },
    { id: 'employee', label: 'Employee Report', icon: Users },
    { id: 'trend', label: 'Monthly Trend', icon: TrendingUp },
    { id: 'absentees', label: 'Top Absentees', icon: Award },
    { id: 'balance', label: 'Leave Balance', icon: BarChart3 },
  ];

  return (
    <Layout title="HR Reports & Analytics">
      <div className="space-y-6">
        {/* Tab bar */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                tab === id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
          {['employee', 'trend'].includes(tab) && (
            <Select value={year} onChange={e => setYear(e.target.value)} className="ml-auto w-32">
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </Select>
          )}
        </div>

        {loading ? <Loader /> : (
          <>
            {/* Department Report */}
            {tab === 'department' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Departments" value={deptReport.length} icon={BarChart3} color="indigo" />
                  <StatCard title="Total Leave Apps" value={deptReport.reduce((s, d) => s + parseInt(d.total_leaves || 0), 0)} icon={BarChart3} color="blue" />
                  <StatCard title="Total Days Taken" value={deptReport.reduce((s, d) => s + parseInt(d.total_days_taken || 0), 0)} icon={BarChart3} color="amber" />
                  <StatCard title="Approval Rate" value={
                    deptReport.reduce((s, d) => s + parseInt(d.total_leaves || 0), 0) > 0
                      ? Math.round((deptReport.reduce((s, d) => s + parseInt(d.approved_leaves || 0), 0) /
                          deptReport.reduce((s, d) => s + parseInt(d.total_leaves || 0), 0)) * 100) + '%'
                      : '—'
                  } icon={BarChart3} color="green" />
                </div>

                <Card title="Leave Applications by Department">
                  <div className="p-4">
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={deptReport} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis type="number" tick={{ fontSize: 12 }} />
                        <YAxis dataKey="department_name" type="category" width={120} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="total_leaves" name="Total" fill="#6366f1" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="approved_leaves" name="Approved" fill="#22c55e" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card title="Department Details">
                  <Table
                    columns={[
                      { header: 'Department', render: r => <span className="font-medium">{r.department_name}</span> },
                      { header: 'Employees', key: 'employee_count' },
                      { header: 'Total Apps', key: 'total_leaves' },
                      { header: 'Approved', key: 'approved_leaves' },
                      { header: 'Total Days', key: 'total_days_taken' },
                      { header: 'Avg Days/Leave', render: r => r.avg_days_per_leave || '—' },
                    ]}
                    data={deptReport}
                  />
                </Card>
              </div>
            )}

            {/* Employee Report */}
            {tab === 'employee' && (
              <Card title={`Employee Leave Report — ${year}`}>
                <Table
                  columns={[
                    { header: 'Employee', render: r => (
                      <div>
                        <p className="font-medium">{r.name}</p>
                        <p className="text-xs text-gray-400">{r.employee_code}</p>
                      </div>
                    )},
                    { header: 'Department', key: 'department_name' },
                    { header: 'Leave Type', key: 'leave_name' },
                    { header: 'Times Taken', key: 'times_taken' },
                    { header: 'Total Days', render: r => <span className="font-semibold text-indigo-600">{r.total_days}</span> },
                    { header: 'Rank (by type)', render: r => (
                      <span className={`font-semibold ${r.absence_rank <= 3 ? 'text-red-500' : 'text-gray-500'}`}>
                        #{r.absence_rank}
                      </span>
                    )},
                  ]}
                  data={empReport}
                  emptyMessage="No leave data for this year"
                />
              </Card>
            )}

            {/* Monthly Trend */}
            {tab === 'trend' && (
              <div className="space-y-6">
                <Card title={`Monthly Leave Trend — ${year}`}>
                  <div className="p-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="total_applications" name="Applications" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="approved" name="Approved" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} />
                        <Line type="monotone" dataKey="rejected" name="Rejected" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card title="Monthly Breakdown">
                  <Table
                    columns={[
                      { header: 'Month', key: 'month' },
                      { header: 'Total Apps', key: 'total_applications' },
                      { header: 'Approved', key: 'approved' },
                      { header: 'Rejected', key: 'rejected' },
                      { header: 'Total Days Approved', key: 'total_days_approved' },
                    ]}
                    data={trend}
                    emptyMessage="No data for this year"
                  />
                </Card>
              </div>
            )}

            {/* Top Absentees */}
            {tab === 'absentees' && (
              <div className="space-y-6">
                <Card title="Top 10 Absentees (This Year)">
                  <div className="p-4">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={absentees.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" height={60} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="total_days_absent" name="Days Absent" radius={[4, 4, 0, 0]}>
                          {absentees.slice(0, 8).map((_, i) => (
                            <Cell key={i} fill={i < 3 ? '#ef4444' : i < 6 ? '#f59e0b' : '#6366f1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card>
                  <Table
                    columns={[
                      { header: 'Rank', render: r => (
                        <span className={`font-bold text-lg ${r.rank <= 3 ? 'text-red-500' : 'text-gray-400'}`}>#{r.rank}</span>
                      )},
                      { header: 'Employee', render: r => (
                        <div>
                          <p className="font-medium">{r.name}</p>
                          <p className="text-xs text-gray-400">{r.employee_code}</p>
                        </div>
                      )},
                      { header: 'Department', key: 'department_name' },
                      { header: 'Leave Count', key: 'leave_count' },
                      { header: 'Total Days Absent', render: r => (
                        <span className={`font-semibold ${r.total_days_absent > 20 ? 'text-red-500' : 'text-gray-700'}`}>
                          {r.total_days_absent}
                        </span>
                      )},
                    ]}
                    data={absentees}
                    emptyMessage="No absence data available"
                  />
                </Card>
              </div>
            )}

            {/* Leave Balance Report */}
            {tab === 'balance' && (
              <Card title="Leave Balance Report — All Employees">
                <Table
                  columns={[
                    { header: 'Employee', render: r => (
                      <div>
                        <p className="font-medium">{r.name}</p>
                        <p className="text-xs text-gray-400">{r.employee_code}</p>
                      </div>
                    )},
                    { header: 'Department', key: 'department_name' },
                    { header: 'Leave Type', key: 'leave_name' },
                    { header: 'Total', key: 'total_days' },
                    { header: 'Used', render: r => <span className="text-amber-600 font-medium">{r.used_days}</span> },
                    { header: 'Available', render: r => (
                      <span className={`font-semibold ${r.available_days < 3 ? 'text-red-500' : 'text-green-600'}`}>
                        {r.available_days}
                      </span>
                    )},
                    { header: 'Utilization', render: r => (
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-gray-100 rounded-full">
                          <div
                            className={`h-full rounded-full ${
                              r.utilization_percent > 80 ? 'bg-red-400' :
                              r.utilization_percent > 50 ? 'bg-amber-400' : 'bg-green-400'
                            }`}
                            style={{ width: `${Math.min(r.utilization_percent, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">{r.utilization_percent}%</span>
                      </div>
                    )},
                  ]}
                  data={balanceReport}
                  emptyMessage="No balance data available"
                />
              </Card>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
