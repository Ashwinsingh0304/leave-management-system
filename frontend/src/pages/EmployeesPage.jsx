import React, { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card, Table, RoleBadge, Button, Modal, Input, Select, EmptyState, Loader } from '../components/common';
import { authAPI, analyticsAPI } from '../services/api';
import { Users, UserPlus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function EmployeesPage() {
  const { hasRole } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: 'Password@123', role: 'employee', department_id: '', manager_id: '', employee_code: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, mgrRes] = await Promise.all([
        authAPI.getUsers({ role: roleFilter || undefined }),
        analyticsAPI.getDepartments(),
        authAPI.getUsers({ role: 'manager' }),
      ]);
      setEmployees(empRes.data || []);
      setDepartments(deptRes.data || []);
      setManagers(mgrRes.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [roleFilter]);

  const filtered = employees.filter(e =>
    e.name?.toLowerCase().includes(search.toLowerCase()) ||
    e.email?.toLowerCase().includes(search.toLowerCase()) ||
    e.employee_code?.toLowerCase().includes(search.toLowerCase())
  );

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name required';
    if (!form.email.trim()) e.email = 'Email required';
    if (!form.password || form.password.length < 8) e.password = 'Min 8 characters';
    if (!form.role) e.role = 'Role required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await authAPI.register(form);
      toast.success('Employee added successfully!');
      setAddOpen(false);
      setForm({ name: '', email: '', password: 'Password@123', role: 'employee', department_id: '', manager_id: '', employee_code: '', phone: '' });
      fetchData();
    } catch (err) {
      toast.error(err.message || 'Failed to add employee');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Employee', render: r => (
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-semibold text-sm">
          {r.name?.charAt(0)}
        </div>
        <div>
          <p className="font-medium text-gray-900">{r.name}</p>
          <p className="text-xs text-gray-400">{r.employee_code || '—'}</p>
        </div>
      </div>
    )},
    { header: 'Email', render: r => <span className="text-gray-600">{r.email}</span> },
    { header: 'Role', render: r => <RoleBadge role={r.role} /> },
    { header: 'Department', render: r => r.department_name || '—' },
    { header: 'Manager', render: r => r.manager_name || '—' },
    { header: 'Joined', render: r => r.join_date ? new Date(r.join_date).toLocaleDateString('en-IN') : '—' },
    { header: 'Status', render: r => (
      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
        {r.is_active ? 'Active' : 'Inactive'}
      </span>
    )},
  ];

  return (
    <Layout title="Employees">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email or code..."
              className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <Select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="w-40">
            <option value="">All Roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="hr">HR</option>
            <option value="admin">Admin</option>
          </Select>
          {hasRole('admin', 'hr') && (
            <Button icon={UserPlus} onClick={() => setAddOpen(true)}>Add Employee</Button>
          )}
        </div>

        <Card>
          {loading ? <Loader /> : filtered.length === 0 ? (
            <EmptyState icon={Users} title="No employees found" description="Try adjusting your search or filters" />
          ) : (
            <Table columns={columns} data={filtered} />
          )}
        </Card>
        <p className="text-xs text-gray-400 text-right">{filtered.length} of {employees.length} employees shown</p>
      </div>

      {/* Add Employee Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Employee" size="lg">
        <form onSubmit={handleAddEmployee} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Full Name *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} error={errors.name} placeholder="John Doe" />
            <Input label="Email *" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} error={errors.email} placeholder="john@company.com" />
            <Input label="Password *" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} error={errors.password} />
            <Input label="Employee Code" value={form.employee_code} onChange={e => setForm(f => ({ ...f, employee_code: e.target.value }))} placeholder="EMP007" />
            <Input label="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="9876543210" />
            <Select label="Role *" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} error={errors.role}>
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="hr">HR</option>
              {hasRole('admin') && <option value="admin">Admin</option>}
            </Select>
            <Select label="Department" value={form.department_id} onChange={e => setForm(f => ({ ...f, department_id: e.target.value }))}>
              <option value="">Select department...</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.department_name}</option>)}
            </Select>
            <Select label="Manager" value={form.manager_id} onChange={e => setForm(f => ({ ...f, manager_id: e.target.value }))}>
              <option value="">Select manager...</option>
              {managers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" loading={submitting} icon={UserPlus}>Add Employee</Button>
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
