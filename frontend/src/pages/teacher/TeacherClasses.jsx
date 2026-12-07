import React, { useEffect, useState } from 'react';
import { Users, BookOpen, ArrowRight, X, ArrowUpDown } from 'lucide-react';
import { teacherService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

export default function TeacherClasses() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected class student roster modal state
  const [selectedOffering, setSelectedOffering] = useState(null);
  const [students, setStudents] = useState([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [sortBy, setSortBy] = useState('rollNumber');
  const [order, setOrder] = useState('asc');

  useEffect(() => {
    teacherService
      .getClasses()
      .then((res) => setClasses(res.data.data || []))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, []);

  const fetchRoster = (offeringId, sortField = sortBy, sortOrder = order) => {
    setRosterLoading(true);
    teacherService
      .getClassStudents(offeringId, { sortBy: sortField, order: sortOrder })
      .then((res) => {
        setStudents(res.data.data?.students || []);
      })
      .catch(() => setStudents([]))
      .finally(() => setRosterLoading(false));
  };

  const openClassRoster = (offering) => {
    setSelectedOffering(offering);
    setSortBy('rollNumber');
    setOrder('asc');
    fetchRoster(offering._id, 'rollNumber', 'asc');
  };

  const handleSortChange = (field) => {
    const nextOrder = sortBy === field && order === 'asc' ? 'desc' : 'asc';
    setSortBy(field);
    setOrder(nextOrder);
    if (selectedOffering) {
      fetchRoster(selectedOffering._id, field, nextOrder);
    }
  };

  if (loading) return <LoadingState message="Loading your assigned classes..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">My Classes</h1>
      </div>

      {classes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No classes assigned"
          description="Your administrator will assign subjects and class groups to your account."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classes.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => openClassRoster(c)}
              className="text-left bg-white border border-sand hover:border-forest/50 rounded-lg p-5 space-y-3 transition-colors group"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                    {c.subject?.code}
                  </span>
                  <h2 className="font-display text-base font-bold text-charcoal mt-2">
                    {c.subject?.name}
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Class {c.classGroup?.name} &bull; Semester {c.classGroup?.semester} &bull;{' '}
                    {c.classGroup?.specialization?.code} ({c.academicYear})
                  </p>
                </div>
                <span className="text-xs font-semibold text-charcoal bg-ivory border border-sand px-2.5 py-1 rounded-md shrink-0">
                  {c.subject?.credits} Credits
                </span>
              </div>

              <div className="pt-3 border-t border-sand/70 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-muted">
                  <Users className="w-3.5 h-3.5 text-forest" />
                  <span>
                    <strong className="text-charcoal">{c.studentCount}</strong> enrolled students
                  </span>
                </span>
                <span className="text-forest font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  View Students <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Class Student Roster Overlay Modal */}
      {selectedOffering && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/45 flex items-center justify-center p-4"
          onClick={() => setSelectedOffering(null)}
        >
          <div
            className="bg-white border border-sand rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-sand bg-ivory/60 flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                  {selectedOffering.subject?.code} &bull; Class {selectedOffering.classGroup?.name}
                </span>
                <h2 className="font-display text-lg font-bold text-charcoal mt-1.5">
                  {selectedOffering.subject?.name}
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Semester {selectedOffering.classGroup?.semester} &bull;{' '}
                  {selectedOffering.classGroup?.specialization?.code} ({selectedOffering.academicYear})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOffering(null)}
                className="p-1 rounded-md text-muted hover:text-charcoal hover:bg-sand-light transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sort Controls Bar */}
            <div className="px-6 py-3 border-b border-sand bg-white flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-charcoal">
                Enrolled Students ({students.length})
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-muted font-medium">Sort by:</span>
                {[
                  { key: 'rollNumber', label: 'Roll Number' },
                  { key: 'name', label: 'Name' },
                  { key: 'cgpa', label: 'CGPA' },
                ].map((opt) => {
                  const active = sortBy === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleSortChange(opt.key)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${active
                          ? 'bg-forest text-white border-forest'
                          : 'bg-ivory text-charcoal border-sand hover:bg-sand-light'
                        }`}
                    >
                      <span>{opt.label}</span>
                      <ArrowUpDown className="w-3 h-3" />
                      {active && (
                        <span className="text-[10px] opacity-85 uppercase">({order})</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Students Table */}
            <div className="overflow-y-auto flex-1">
              {rosterLoading ? (
                <LoadingState message="Loading student roster..." />
              ) : students.length === 0 ? (
                <div className="p-10 text-center text-xs text-muted">
                  No students enrolled in this class yet.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-ivory text-muted text-xs uppercase tracking-wider border-b border-sand sticky top-0">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Roll Number</th>
                      <th className="px-6 py-3 font-semibold">Student Name</th>
                      <th className="px-6 py-3 font-semibold">Email</th>
                      <th className="px-6 py-3 font-semibold text-center">Subject Attendance</th>
                      <th className="px-6 py-3 font-semibold text-right">Current CGPA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/60">
                    {students.map((stu) => {
                      const pct = stu.subjectAttendancePct ?? 0;
                      const below = pct < 75;
                      return (
                        <tr key={stu._id} className="hover:bg-ivory/50">
                          <td className="px-6 py-3 font-semibold text-forest whitespace-nowrap">
                            {stu.rollNumber}
                          </td>
                          <td className="px-6 py-3 font-medium text-charcoal">{stu.name}</td>
                          <td className="px-6 py-3 text-xs text-muted">{stu.email}</td>
                          <td className="px-6 py-3 text-center whitespace-nowrap">
                            {stu.conductedClasses > 0 ? (
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                  below
                                    ? 'bg-[#FBEAE8] text-[#9E2A2B]'
                                    : 'bg-[#E9F2EA] text-[#2D5A36]'
                                }`}
                              >
                                {pct}% ({stu.attendedClasses}/{stu.conductedClasses})
                              </span>
                            ) : (
                              <span className="text-xs text-muted">—</span>
                            )}
                          </td>
                          <td className="px-6 py-3 text-right font-semibold text-charcoal whitespace-nowrap">
                            {stu.cgpa !== null && stu.cgpa !== undefined
                              ? stu.cgpa.toFixed(2)
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
