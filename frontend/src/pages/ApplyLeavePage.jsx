import React, { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card, Button, Select, Input, Textarea } from '../components/common';
import { leavesAPI } from '../services/api';
import { useLeaveBalance } from '../hooks';
import toast from 'react-hot-toast';
import { CalendarDays, Info } from 'lucide-react';

export default function ApplyLeavePage() {
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [form, setForm] = useState({ leave_type_id: '', from_date: '', to_date: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState(0);
  const { balance } = useLeaveBalance();

  useEffect(() => {
    leavesAPI.getTypes().then(r => setLeaveTypes(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.from_date && form.to_date) {
      const start = new Date(form.from_date);
      const end = new Date(form.to_date);
      if (end >= start) {
        let d = 0, cur = new Date(start);
        while (cur <= end) {
          const day = cur.getDay();
          if (day !== 0 && day !== 6) d++;
          cur.setDate(cur.getDate() + 1);
        }
        setDays(d);
      } else setDays(0);
    }
  }, [form.from_date, form.to_date]);

  const getBalance = (typeId) => {
    const b = balance.find(b => b.leave_type_id === parseInt(typeId));
    return b ? b.available_days : null;
  };

  const validate = () => {
    const e = {};
    if (!form.leave_type_id) e.leave_type_id = 'Select leave type';
    if (!form.from_date) e.from_date = 'From date required';
    if (!form.to_date) e.to_date = 'To date required';
    if (form.from_date && form.to_date && new Date(form.to_date) < new Date(form.from_date)) {
      e.to_date = 'To date must be after from date';
    }
    if (!form.reason || form.reason.length < 10) e.reason = 'Reason must be at least 10 characters';
    if (form.leave_type_id) {
      const avail = getBalance(form.leave_type_id);
      if (avail !== null && days > avail) e.leave_type_id = `Insufficient balance. Available: ${avail} days`;
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await leavesAPI.apply(form);
      toast.success('Leave application submitted successfully!');
      setForm({ leave_type_id: '', from_date: '', to_date: '', reason: '' });
      setDays(0);
    } catch (err) {
      toast.error(err.message || 'Failed to apply leave');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const selectedBalance = form.leave_type_id ? getBalance(form.leave_type_id) : null;

  return (
    <Layout title="Apply for Leave">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Balance cards */}
        {balance.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {balance.slice(0, 6).map(b => (
              <div
                key={b.id}
                onClick={() => setForm(f => ({ ...f, leave_type_id: String(b.leave_type_id) }))}
                className={`cursor-pointer p-3 rounded-xl text-center border-2 transition-all ${
                  form.leave_type_id === String(b.leave_type_id)
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-gray-100 bg-white hover:border-indigo-200'
                }`}
              >
                <div className={`text-2xl font-bold ${b.available_days < 3 ? 'text-red-500' : 'text-indigo-600'}`}>
                  {b.available_days}
                </div>
                <div className="text-xs text-gray-500 mt-1 leading-tight">{b.leave_name.split(' ')[0]}</div>
              </div>
            ))}
          </div>
        )}

        <Card title="Leave Application Form">
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <Select
              label="Leave Type *"
              value={form.leave_type_id}
              onChange={e => setForm(f => ({ ...f, leave_type_id: e.target.value }))}
              error={errors.leave_type_id}
            >
              <option value="">Select leave type...</option>
              {leaveTypes.map(lt => (
                <option key={lt.id} value={lt.id}>{lt.leave_name}</option>
              ))}
            </Select>

            {selectedBalance !== null && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg text-sm text-blue-700">
                <Info className="w-4 h-4" />
                Available balance: <strong>{selectedBalance} days</strong>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="From Date *"
                type="date"
                value={form.from_date}
                min={today}
                onChange={e => setForm(f => ({ ...f, from_date: e.target.value }))}
                error={errors.from_date}
              />
              <Input
                label="To Date *"
                type="date"
                value={form.to_date}
                min={form.from_date || today}
                onChange={e => setForm(f => ({ ...f, to_date: e.target.value }))}
                error={errors.to_date}
              />
            </div>

            {days > 0 && (
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg text-sm text-green-700">
                <CalendarDays className="w-4 h-4" />
                <strong>{days} working day{days > 1 ? 's' : ''}</strong> (weekends excluded)
              </div>
            )}

            <Textarea
              label="Reason *"
              value={form.reason}
              onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
              error={errors.reason}
              placeholder="Please provide a detailed reason for your leave request (minimum 10 characters)..."
              rows={4}
            />

            <div className="flex gap-3 pt-2">
              <Button type="submit" loading={loading} icon={CalendarDays} size="lg">
                Submit Application
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => { setForm({ leave_type_id: '', from_date: '', to_date: '', reason: '' }); setErrors({}); setDays(0); }}
              >
                Clear
              </Button>
            </div>
          </form>
        </Card>

        {/* Info card */}
        <Card>
          <div className="p-6">
            <h3 className="font-semibold text-gray-700 mb-3">Approval Workflow</h3>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              {['You Submit', 'Manager Reviews', 'HR Final Approval', 'Balance Updated'].map((step, i) => (
                <React.Fragment key={step}>
                  <div className="flex items-center gap-1">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-xs flex items-center justify-center font-bold">{i + 1}</div>
                    <span>{step}</span>
                  </div>
                  {i < 3 && <div className="text-gray-300">→</div>}
                </React.Fragment>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
