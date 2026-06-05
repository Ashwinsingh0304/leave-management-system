import React, { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card, Table, StatCard, Loader } from '../components/common';
import { analyticsAPI } from '../services/api';
import { Building2, Users } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.getDepartments()
      .then(r => setDepartments(r.data || []))
      .finally(() => setLoading(false));
  }, []);

  const pieData = departments.map(d => ({ name: d.department_name, value: parseInt(d.employee_count) || 0 })).filter(d => d.value > 0);

  return (
    <Layout title="Departments">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard title="Total Departments" value={departments.length} icon={Building2} color="indigo" />
          <StatCard title="Total Employees" value={departments.reduce((s, d) => s + parseInt(d.employee_count || 0), 0)} icon={Users} color="blue" />
          <StatCard title="Avg Team Size" value={
            departments.length > 0
              ? Math.round(departments.reduce((s, d) => s + parseInt(d.employee_count || 0), 0) / departments.length)
              : 0
          } icon={Users} color="green" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Department Distribution">
            <div className="p-4">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name} (${value})`} labelLine={false}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Department List">
            {loading ? <Loader /> : (
              <Table
                columns={[
                  { header: 'Department', render: r => (
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">
                        {r.department_name?.charAt(0)}
                      </div>
                      <span className="font-medium">{r.department_name}</span>
                    </div>
                  )},
                  { header: 'Employees', render: r => (
                    <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full text-sm font-medium">
                      <Users className="w-3 h-3" />{r.employee_count}
                    </span>
                  )},
                  { header: 'Created', render: r => new Date(r.created_at).toLocaleDateString('en-IN') },
                ]}
                data={departments}
              />
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
}
