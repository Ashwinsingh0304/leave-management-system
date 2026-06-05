import React, { useState, useEffect } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card, Table, StatusBadge, Button, Modal, Select, EmptyState, Loader } from '../components/common';
import { leavesAPI } from '../services/api';
import { CalendarDays, Eye, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MyLeavesPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const res = await leavesAPI.getMyLeaves({ status: statusFilter || undefined, page, limit: 10 });
      setLeaves(res.data?.data || []);
      setPagination(res.data?.pagination || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeaves(); }, [statusFilter, page]);

  const openDetail = async (leave) => {
    setLoadingDetail(true);
    setDetailOpen(true);
    try {
      const res = await leavesAPI.getById(leave.id);
      setSelectedLeave(res.data);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this leave?')) return;
    try {
      await leavesAPI.cancel(id);
      toast.success('Leave cancelled');
      fetchLeaves();
    } catch {}
  };

  const columns = [
    { header: 'Leave Type', render: r => <span className="font-medium">{r.leave_name}</span> },
    { header: 'From', render: r => new Date(r.from_date).toLocaleDateString('en-IN') },
    { header: 'To', render: r => new Date(r.to_date).toLocaleDateString('en-IN') },
    { header: 'Days', render: r => <span className="font-semibold">{r.total_days}</span> },
    { header: 'Status', render: r => <StatusBadge status={r.status} /> },
    { header: 'Applied', render: r => new Date(r.created_at).toLocaleDateString('en-IN') },
    {
      header: 'Actions',
      render: r => (
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" icon={Eye} onClick={() => openDetail(r)}>View</Button>
          {['pending', 'manager_approved'].includes(r.status) && (
            <Button size="sm" variant="ghost" icon={XCircle} onClick={() => handleCancel(r.id)}
              className="text-red-600 hover:bg-red-50">Cancel</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Layout title="My Leave Applications">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="w-48"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="manager_approved">Manager Approved</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </Select>
          <span className="text-sm text-gray-500">Total: {pagination.total || 0} applications</span>
        </div>

        <Card>
          {loading ? (
            <Loader />
          ) : leaves.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No leave applications found"
              description="Apply for your first leave"
            />
          ) : (
            <>
              <Table columns={columns} data={leaves} />
              {pagination.totalPages > 1 && (
                <div className="flex justify-center gap-2 p-4 border-t">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                  <span className="px-3 py-1.5 text-sm text-gray-600">{page} / {pagination.totalPages}</span>
                  <Button variant="secondary" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Detail Modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Leave Application Details" size="lg">
        {loadingDetail ? (
          <Loader />
        ) : selectedLeave && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Employee', selectedLeave.employee_name],
                ['Employee Code', selectedLeave.employee_code],
                ['Department', selectedLeave.department_name],
                ['Leave Type', selectedLeave.leave_name],
                ['From', new Date(selectedLeave.from_date).toLocaleDateString('en-IN')],
                ['To', new Date(selectedLeave.to_date).toLocaleDateString('en-IN')],
                ['Total Days', `${selectedLeave.total_days} days`],
                ['Status', null],
              ].map(([label, value]) => (
                <div key={label} className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 font-medium">{label}</p>
                  {label === 'Status'
                    ? <StatusBadge status={selectedLeave.status} />
                    : <p className="font-medium text-gray-900 mt-1">{value || '—'}</p>
                  }
                </div>
              ))}
            </div>

            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-xs text-gray-500 font-medium mb-1">Reason</p>
              <p className="text-gray-700 text-sm">{selectedLeave.reason}</p>
            </div>

            {/* Approval Timeline */}
            {selectedLeave.history?.length > 0 && (
              <div>
                <h4 className="font-semibold text-gray-700 mb-3">Approval History</h4>
                <div className="space-y-3">
                  {selectedLeave.history.map((h, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold flex items-center justify-center">
                          {h.actor_name?.charAt(0)}
                        </div>
                        {i < selectedLeave.history.length - 1 && <div className="w-0.5 h-4 bg-gray-200 mt-1" />}
                      </div>
                      <div className="pb-3">
                        <p className="text-sm font-medium text-gray-800">{h.actor_name} <span className="text-gray-400 font-normal">({h.actor_role})</span></p>
                        <p className="text-xs text-gray-500">{h.action.replace(/_/g, ' ').toUpperCase()}</p>
                        {h.remarks && <p className="text-xs text-gray-500 mt-0.5 italic">"{h.remarks}"</p>}
                        <p className="text-xs text-gray-400 mt-0.5">{new Date(h.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </Layout>
  );
}
