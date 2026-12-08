import React, { useEffect, useState } from 'react';
import { GraduationCap, Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

const EMPTY_FORM = {
  name: '',
  email: '',
  rollNumber: '',
  password: '',
  classGroup: '',
  specialization: '',
  semester: '5',
  cgpa: '',
  isActive: true,
};

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ classGroups: [], specializations: [] });
  const [loading, setLoading] = useState(true);

  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterClass) params.classGroupId = filterClass;
      if (filterStatus) params.status = filterStatus;
      if (search.trim()) params.search = search.trim();
      const res = await adminService.getStudents(params);
      setStudents(res.data.data || []);
    } catch {
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    adminService
      .getMeta()
      .then((res) => setMeta(res.data.data || { classGroups: [], specializations: [] }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [filterClass, filterStatus]);

  const openCreate = () => {
    setEditingStudent(null);
    setForm({
      ...EMPTY_FORM,
      classGroup: meta.classGroups[0]?._id || '',
      specialization: meta.specializations[0]?._id || '',
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditingStudent(s);
    setForm({
      name: s.name || '',
      email: s.email || '',
      rollNumber: s.rollNumber || '',
      password: '',
      classGroup: s.classGroup?._id || '',
      specialization: s.specialization?._id || '',
      semester: s.semester ? String(s.semester) : '5',
      cgpa: s.cgpa !== null && s.cgpa !== undefined ? String(s.cgpa) : '',
      isActive: s.isActive !== false,
    });
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      if (editingStudent) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await adminService.updateStudent(editingStudent._id, payload);
      } else {
        await adminService.createStudent(form);
      }
      setModalOpen(false);
      fetchStudents();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save student.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete student ${s.name} (${s.rollNumber})?`)) return;
    try {
      await adminService.deleteStudent(s._id);
      setStudents((prev) => prev.filter((item) => item._id !== s._id));
    } catch {
      // ignore
    }
  };

  const filtered = students.filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.rollNumber?.toLowerCase().includes(q) ||
      s.email?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-charcoal">Students</h1>
          <p className="text-xs text-muted mt-0.5">
            View, add, and update student profiles, class assignments, and academic info
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
        >
          <Plus className="w-4 h-4" />
          Add Student
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-sand rounded-lg p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select
          value={filterClass}
          onChange={(e) => setFilterClass(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="">All Classes</option>
          {meta.classGroups.map((cg) => (
            <option key={cg._id} value={cg._id}>
              {cg.name} (Sem {cg.semester})
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-xs border border-sand rounded-md bg-white text-charcoal focus:outline-none focus:border-forest"
        >
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, roll no, or email..."
            className="w-full pl-8 pr-3 py-2 text-xs border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingState message="Loading students..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students found"
          description="Try adjusting your search or add a new student."
        />
      ) : (
        <div className="bg-white border border-sand rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                <tr>
                  <th className="px-5 py-3 font-semibold">Roll No</th>
                  <th className="px-5 py-3 font-semibold">Student</th>
                  <th className="px-5 py-3 font-semibold">Class</th>
                  <th className="px-5 py-3 font-semibold">CGPA</th>
                  <th className="px-5 py-3 font-semibold">Attendance</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {filtered.map((s) => (
                  <tr key={s._id} className="hover:bg-ivory/40">
                    <td className="px-5 py-3 font-semibold text-forest text-xs whitespace-nowrap">
                      {s.rollNumber || '—'}
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-xs font-semibold text-charcoal">{s.name}</div>
                      <div className="text-[11px] text-muted">{s.email}</div>
                    </td>
                    <td className="px-5 py-3 text-xs text-charcoal">
                      {s.classGroup?.name || '—'} {s.semester ? `(Sem ${s.semester})` : ''}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-charcoal">
                      {s.cgpa !== null && s.cgpa !== undefined ? s.cgpa.toFixed(2) : '—'}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-charcoal">
                      {s.attendancePercentage !== null ? `${s.attendancePercentage}%` : '—'}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          s.isActive !== false
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {s.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="p-1.5 rounded border border-sand text-charcoal hover:bg-ivory"
                          title="Edit student"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="p-1.5 rounded border border-sand text-red-600 hover:bg-red-50"
                          title="Delete student"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-sand rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-charcoal">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-muted">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Roll Number</label>
                  <input
                    type="text"
                    required
                    value={form.rollNumber}
                    onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    {editingStudent ? 'New Password (optional)' : 'Password'}
                  </label>
                  <input
                    type="password"
                    required={!editingStudent}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingStudent ? 'Leave blank to keep' : 'Min 6 chars'}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Class</label>
                  <select
                    value={form.classGroup}
                    onChange={(e) => setForm({ ...form, classGroup: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                  >
                    <option value="">None</option>
                    {meta.classGroups.map((cg) => (
                      <option key={cg._id} value={cg._id}>
                        {cg.name} (Sem {cg.semester})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Specialization
                  </label>
                  <select
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md bg-white"
                  >
                    <option value="">None</option>
                    {meta.specializations.map((sp) => (
                      <option key={sp._id} value={sp._id}>
                        {sp.code} — {sp.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">CGPA</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={form.cgpa}
                    onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-sand rounded-md"
                  />
                </div>
              </div>

              {editingStudent && (
                <label className="flex items-center gap-2 text-xs text-charcoal">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active Account
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-sand text-xs font-semibold text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90"
                >
                  {saving ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
