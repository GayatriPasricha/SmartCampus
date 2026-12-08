import React, { useEffect, useState } from 'react';
import { MessageSquare, Clock, X } from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

const CATEGORIES = ['Academic', 'Infrastructure', 'Technical', 'Classroom', 'Other'];

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [adminResponse, setAdminResponse] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      const res = await adminService.getComplaints(params);
      setComplaints(res.data.data || []);
    } catch {
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [statusFilter, categoryFilter]);

  const openModal = (c) => {
    setSelected(c);
    setNextStatus(c.status);
    setAdminResponse(c.adminResponse || '');
    setNote('');
    setErrorMsg('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setErrorMsg('');
    setSaving(true);
    try {
      await adminService.updateComplaint(selected._id, {
        status: nextStatus,
        adminResponse,
        note,
      });
      setSelected(null);
      fetchComplaints();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update complaint.');
    } finally {
      setSaving(false);
    }
  };

  const availableTransitions = selected
    ? selected.status === 'Pending'
      ? ['Pending', 'In Progress', 'Resolved']
      : selected.status === 'In Progress'
        ? ['In Progress', 'Resolved']
        : ['Resolved']
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Complaints & Queries</h1>
        <p className="text-xs text-muted mt-0.5">
          Review student complaints, post responses, and update resolution status
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-sand rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading complaints..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No complaints found"
          description="No student complaints match the selected filters."
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => openModal(c)}
              className="w-full text-left bg-white border border-sand rounded-lg p-5 hover:border-forest/40 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-ivory border border-sand text-[11px] font-semibold text-charcoal">
                      {c.category}
                    </span>
                    <h2 className="font-display text-sm font-semibold text-charcoal">{c.title}</h2>
                  </div>
                  <p className="text-xs text-muted mt-1">
                    {c.student?.name} ({c.student?.rollNumber}) •{' '}
                    {new Date(c.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <p className="text-xs text-charcoal/85 mt-2.5 line-clamp-2">{c.description}</p>
              {c.adminResponse && (
                <div className="mt-2.5 text-xs text-forest font-medium">
                  Response: {c.adminResponse}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-charcoal">Complaint Details</h2>
                <StatusBadge status={selected.status} />
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="flex-1 overflow-y-auto p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="p-4 rounded-lg bg-ivory border border-sand space-y-1.5">
                <div className="text-xs font-semibold text-forest">{selected.category}</div>
                <div className="text-sm font-bold text-charcoal">{selected.title}</div>
                <div className="text-xs text-muted">
                  From {selected.student?.name} ({selected.student?.rollNumber})
                </div>
                <p className="text-xs text-charcoal/90 pt-1 leading-relaxed">
                  {selected.description}
                </p>
              </div>

              {selected.statusHistory?.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-charcoal flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-muted" /> Status Timeline
                  </div>
                  <div className="space-y-1.5 pl-3 border-l-2 border-sand">
                    {selected.statusHistory.map((h, idx) => (
                      <div key={idx} className="text-xs">
                        <span className="font-semibold text-charcoal">{h.status}</span>
                        <span className="text-muted ml-2">
                          {new Date(h.updatedAt).toLocaleString()}
                        </span>
                        {h.note && <div className="text-muted text-[11px]">{h.note}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                >
                  {availableTransitions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Admin Response (visible to student)
                </label>
                <textarea
                  rows={3}
                  value={adminResponse}
                  onChange={(e) => setAdminResponse(e.target.value)}
                  placeholder="Write an official response..."
                  className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Timeline Note (optional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Assigned to IT Maintenance"
                  className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg border border-sand text-xs font-semibold text-charcoal"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
                >
                  {saving ? 'Updating...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
