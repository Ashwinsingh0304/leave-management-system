import React, { useState, useEffect, useCallback } from 'react';
import { Layout } from '../components/layout/Layout';
import { Card, Table, StatusBadge, Button, Modal, Loader, EmptyState, Select, Textarea } from '../components/common';
import { leavesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CheckCircle, XCircle, Eye, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ApprovalsPage({ isHR = false }) {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [actionOpen, setActionOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState({ action: '', remarks: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState(isHR ? 'manager_approved' : 'pending');

  const title = isHR ? 'HR Approvals' : 'Manager Approvals';

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leavesAPI.getAllLeaves({ status: statusFilter });
      setLeaves(res.data?.data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const openAction = (leave, action) => {
    setSelectedLeave(leave);
    setPendingAction({ action, remarks: '' });
    setActionOpen(true);
  };

  const openDetail = async (leave) => {
    const res = await leavesAPI.getById(leave.id);
    setSelectedLeave(res.data);
    setDetailOpen(true);
  };

  const handleAction = async () => {
    if (!pendingAction.action || !selectedLeave) return;
    setActionLoading(true);
    try {
      if (isHR) {
        await leavesAPI.hrAction(selectedLeave.id, { action: pendingAction.action, remarks: pendingAction.remarks });
      } else {
        await leavesAPI.managerAction(selectedLeave.id, { action: pendingAction.action, remarks: pendingAction.remarks });
      }
      toast.success(`Leave ${pendingAction.action}d successfully`);
      setActionOpen(false);
      fetchLeaves();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingStatuses = isHR
    ? ['manager_approved', 'pending', 'approved', 'hr_rejected']
    : ['pending', 'manager_approved', 'manager_rejected', 'approved'];

  const columns = [
    { header: 'Employee', render: r => (
      <div>
        <p className="font-medium text-gray-900">{r.employee_name}</p>
        <p className="text-xs text-gray-400">{r.employee_code}</p>
      </div>
    )},
    { header: 'Department', render: r => r.department_name },
    { header: 'Leave Type', render: r => r.leave_name },
    { header: 'Period', render: r => (
      <div className="text-sm">
        <p>{new Date(r.from_date).toLocaleDateString('en-IN')}</p>
        <p className="text-gray-400">to {new Date(r.to_date).toLocaleDateString('en-IN')}</p>
      </div>
    )},
    { header: 'Days', render: r => <span className="font-semibold text-indigo-600">{r.total_days}d</span> },
    { header: 'Status', render: r => <StatusBadge status={r.status} /> },
    {
      header: 'Actions',
      render: r => {
        const canAct = isHR ? r.status === 'manager_approved' : r.status === 'pending';
        return (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" icon={Eye} onClick={() => openDetail(r)}>View</Button>
            {canAct && (
              <>
                <Button size="sm" variant="success" icon={CheckCircle} onClick={() => openAction(r, 'approve')}>Approve</Button>
                <Button size="sm" variant="danger" icon={XCircle} onClick={() => openAction(r, 'reject')}>Reject</Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <Layout title={title}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-52">
            {pendingStatuses.map(s => (
              <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </Select>
          <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
            <Clock className="w-4 h-4" />
            {leaves.filter(l => isHR ? l.status === 'manager_approved' : l.status === 'pending').length} awaiting action
          </div>
        </div>

        <Card>
          {loading ? (
            <Loader />
          ) : leaves.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="No leave requests found"
              description="No requests match the current filter"
            />
          ) : (
            <Table columns={columns} data={leaves} />
          )}
        </Card>
      </div>

      {/* Action Modal */}
      <Modal
        open={actionOpen}
        onClose={() => setActionOpen(false)}
        title={`${pendingAction.action === 'approve' ? 'Approve' : 'Reject'} Leave Request`}
      >
        {selectedLeave && (
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-xl space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Employee</span><span className="font-medium">{selectedLeave.employee_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Leave Type</span><span>{selectedLeave.leave_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Period</span><span>{new Date(selectedLeave.from_date).toLocaleDateString()} - {new Date(selectedLeave.to_date).toLocaleDateString()}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Days</span><span className="font-semibold">{selectedLeave.total_days}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Reason</span><span className="text-right max-w-xs">{selectedLeave.reason}</span></div>
            </div>
            <Textarea
              label={`Remarks ${pendingAction.action === 'reject' ? '(Required for rejection)' : '(Optional)'}`}
              value={pendingAction.remarks}
              onChange={e => setPendingAction(p => ({ ...p, remarks: e.target.value }))}
              placeholder="Add any remarks or comments..."
            />
            <div className="flex gap-3">
              <Button
                onClick={handleAction}
                loading={actionLoading}
                variant={pendingAction.action === 'approve' ? 'success' : 'danger'}
                icon={pendingAction.action === 'approve' ? CheckCircle : XCircle}
                className="flex-1 justify-center"
              >
                Confirm {pendingAction.action === 'approve' ? 'Approval' : 'Rejection'}
              </Button>
              <Button variant="secondary" onClick={() => setActionOpen(false)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Detail Modal */}
      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Leave Details" size="lg">
        {selectedLeave && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Employee', selectedLeave.employee_name],
                ['Code', selectedLeave.employee_code],
                ['Department', selectedLeave.department_name],
                ['Leave Type', selectedLeave.leave_name],
                ['From', new Date(selectedLeave.from_date).toLocaleDateString('en-IN')],
                ['To', new Date(selectedLeave.to_date).toLocaleDateString('en-IN')],
                ['Days', selectedLeave.total_days],
              ].map(([label, value]) => (
                <div key={label} className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-400">{label}</p>
                  <p className="font-medium text-gray-800">{value}</p>
                </div>
              ))}
            </div>
            <div className="bg-gray-50 p-3 rounded-lg text-sm">
              <p className="text-xs text-gray-400 mb-1">Reason</p>
              <p>{selectedLeave.reason}</p>
            </div>
            {selectedLeave.history?.length > 0 && (
              <div>
                <p className="font-semibold text-gray-700 mb-2 text-sm">Approval Timeline</p>
                <div className="space-y-2">
                  {selectedLeave.history.map((h, i) => (
                    <div key={i} className="flex gap-3 p-2 rounded-lg bg-gray-50 text-sm">
                      <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-bold flex-shrink-0">
                        {h.actor_name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{h.actor_name} <span className="text-gray-400 font-normal">· {h.action.replace(/_/g, ' ')}</span></p>
                        {h.remarks && <p className="text-gray-500 text-xs">"{h.remarks}"</p>}
                        <p className="text-gray-400 text-xs">{new Date(h.created_at).toLocaleString()}</p>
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
