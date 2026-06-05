import { useState, useEffect, useCallback } from 'react';
import { leavesAPI, analyticsAPI, authAPI } from '../services/api';
import toast from 'react-hot-toast';

export const useLeave = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({});

  const fetchMyLeaves = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await leavesAPI.getMyLeaves(params);
      setLeaves(res.data.data || []);
      setPagination(res.data.pagination || {});
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAllLeaves = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await leavesAPI.getAllLeaves(params);
      setLeaves(res.data.data || []);
      setPagination(res.data.pagination || {});
    } finally {
      setLoading(false);
    }
  }, []);

  const applyLeave = useCallback(async (data) => {
    const res = await leavesAPI.apply(data);
    toast.success('Leave applied successfully!');
    return res;
  }, []);

  const cancelLeave = useCallback(async (id) => {
    await leavesAPI.cancel(id);
    toast.success('Leave cancelled');
  }, []);

  return { leaves, loading, pagination, fetchMyLeaves, fetchAllLeaves, applyLeave, cancelLeave };
};

export const useLeaveBalance = (employeeId) => {
  const [balance, setBalance] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const res = await analyticsAPI.getLeaveBalance(employeeId);
        setBalance(res.data || []);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [employeeId]);

  return { balance, loading };
};

export const useDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await analyticsAPI.getDashboard();
        setStats(res.data);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  return { stats, loading };
};

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await leavesAPI.getNotifications();
      setNotifications(res.data || []);
    } catch {}
  }, []);

  const markRead = useCallback(async (id) => {
    await leavesAPI.markRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const unreadCount = notifications.filter(n => !n.is_read).length;
  return { notifications, unreadCount, markRead, fetchNotifications };
};

export const useEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchEmployees = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await authAPI.getUsers(params);
      setEmployees(res.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  return { employees, loading, fetchEmployees };
};
