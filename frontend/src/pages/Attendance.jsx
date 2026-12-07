import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, AlertTriangle, Info, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { attendanceService } from '../services/api';
import LoadingState from '../components/LoadingState';

export default function Attendance() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState(null);
  const [subjects, setSubjects] = useState([]);

  // Subject detail overlay modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [modalError, setModalError] = useState('');
  const [calMonth, setCalMonth] = useState(new Date().getMonth() + 1);
  const [calYear, setCalYear] = useState(new Date().getFullYear());

  const openSubjectModal = (subjectId) => {
    const now = new Date();
    setCalMonth(now.getMonth() + 1);
    setCalYear(now.getFullYear());
    setModalOpen(true);
    setModalLoading(true);
    setModalData(null);
    setModalError('');
    attendanceService
      .getSubjectHistory(subjectId)
      .then((res) => setModalData(res.data.data))
      .catch(() => setModalError('Could not load subject attendance details.'))
      .finally(() => setModalLoading(false));
  };

  const handlePrevCalMonth = () => {
    if (calMonth === 1) {
      setCalMonth(12);
      setCalYear((y) => y - 1);
    } else {
      setCalMonth((m) => m - 1);
    }
  };

  const handleNextCalMonth = () => {
    if (calMonth === 12) {
      setCalMonth(1);
      setCalYear((y) => y + 1);
    } else {
      setCalMonth((m) => m + 1);
    }
  };

  const closeSubjectModal = () => {
    setModalOpen(false);
    setModalData(null);
    setModalError('');
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([attendanceService.getOverview(), attendanceService.getSubjects()])
      .then(([ovRes, subRes]) => {
        if (!active) return;
        setOverview(ovRes.data.data);
        setSubjects(subRes.data.data || []);
      })
      .catch(() => {
        if (active) setError('Failed to load attendance data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState message="Loading attendance records..." />;
  if (error) {
    return (
      <div className="p-4 rounded-lg bg-terracotta-soft border border-terracotta/40 text-[#7A3F25] text-sm">
        {error}
      </div>
    );
  }

  const pct = overview?.currentPercentage ?? 0;
  const isBelow = overview?.status === 'BELOW_THRESHOLD';
  const isExact = overview?.status === 'AT_THRESHOLD';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Attendance Management</h1>

      </div>

      {/* A. Overall Attendance */}
      <div className="bg-white border border-sand rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Overall Attendance
            </div>
            <div className="flex items-baseline gap-3 mt-1">
              <span
                className={`font-display text-3xl font-bold ${isBelow ? 'text-terracotta' : 'text-forest'
                  }`}
              >
                {pct}%
              </span>
              <span className="text-xs font-medium text-muted">Minimum required: 75%</span>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md border text-xs font-semibold ${isBelow
                ? 'bg-terracotta-soft border-terracotta/40 text-[#7A3F25]'
                : isExact
                  ? 'bg-sand-light border-sand text-charcoal'
                  : 'bg-sage-soft border-sage/60 text-forest'
              }`}
          >
            {isBelow ? (
              <AlertTriangle className="w-4 h-4 text-terracotta" />
            ) : isExact ? (
              <Info className="w-4 h-4 text-charcoal" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-forest" />
            )}
            <span>
              {isBelow
                ? 'Below the 75% requirement'
                : isExact
                  ? 'Exactly at the 75% requirement'
                  : 'Above the 75% requirement'}
            </span>
          </div>
        </div>

        {/* Visual Progress Bar with 75% marker */}
        <div className="mt-5 relative">
          <div className="h-2.5 w-full bg-sand-light rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${isBelow ? 'bg-terracotta' : 'bg-forest'
                }`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-charcoal/40"
            style={{ left: '75%' }}
            title="75% Minimum Requirement"
          />
          <div className="flex justify-between text-[11px] text-muted mt-1.5">
            <span>0%</span>
            <span className="font-semibold text-charcoal" style={{ marginLeft: '48%' }}>
              75% Target
            </span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* B. Subject-wise Attendance Cards */}
      <div>
        <h2 className="font-display text-sm font-semibold text-charcoal mb-3">
          Subject-wise Attendance
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((subj) => {
            const subBelow = subj.status === 'BELOW_THRESHOLD';
            const subExact = subj.status === 'AT_THRESHOLD';
            return (
              <button
                key={subj._id}
                type="button"
                onClick={() => openSubjectModal(subj._id)}
                className="text-left bg-white border border-sand rounded-lg p-5 hover:border-forest/50 transition-colors flex flex-col justify-between group"
              >
                <div className="w-full">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                        {subj.code}
                      </span>
                      <h3 className="font-display text-sm font-semibold text-charcoal mt-2">
                        {subj.name}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        {subj.teacher?.name || 'Faculty'} &bull; {subj.credits} Credits
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-display text-xl font-bold ${subBelow ? 'text-terracotta' : 'text-forest'
                          }`}
                      >
                        {subj.currentPercentage}%
                      </div>
                      <div className="text-[11px] text-muted">
                        {subj.attended}/{subj.conducted} classes
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 h-1.5 w-full bg-sand-light rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${subBelow ? 'bg-terracotta' : subExact ? 'bg-sage' : 'bg-forest'
                        }`}
                      style={{ width: `${Math.min(100, subj.currentPercentage)}%` }}
                    />
                  </div>
                </div>

                <div className="w-full mt-4 pt-3 border-t border-sand/70 flex items-center justify-end text-xs">
                  <span className="text-forest font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    View <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Details Overlay Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-charcoal/45 flex items-center justify-center p-4"
          onClick={closeSubjectModal}
        >
          <div
            className="bg-white border border-sand rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-sand bg-ivory/60 flex items-start justify-between gap-4">
              {modalData ? (
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage-soft px-2 py-0.5 rounded">
                    {modalData.subject?.code}
                  </span>
                  <h2 className="font-display text-lg font-bold text-charcoal mt-1.5">
                    {modalData.subject?.name}
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    {modalData.subject?.teacher?.name || 'Faculty'} &bull;{' '}
                    {modalData.subject?.credits} Credits
                  </p>
                </div>
              ) : (
                <div className="font-display text-sm font-semibold text-charcoal">
                  Subject Attendance Details
                </div>
              )}

              <button
                type="button"
                onClick={closeSubjectModal}
                className="p-1 rounded-md text-muted hover:text-charcoal hover:bg-sand-light transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {modalLoading ? (
                <LoadingState message="Loading subject attendance..." />
              ) : modalError ? (
                <div className="p-4 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#9E2A2B]">
                  {modalError}
                </div>
              ) : modalData ? (
                <>
                  {/* Summary Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-md bg-ivory border border-sand">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Percentage
                      </div>
                      <div
                        className={`font-display text-xl font-bold mt-1 ${modalData.status === 'BELOW_THRESHOLD'
                            ? 'text-terracotta'
                            : 'text-forest'
                          }`}
                      >
                        {modalData.currentPercentage}%
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-ivory border border-sand">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Conducted
                      </div>
                      <div className="font-display text-xl font-bold text-charcoal mt-1">
                        {modalData.conducted}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-ivory border border-sand">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Attended
                      </div>
                      <div className="font-display text-xl font-bold text-[#2D5A36] mt-1">
                        {modalData.attended}
                      </div>
                    </div>
                    <div className="p-3 rounded-md bg-ivory border border-sand">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Missed
                      </div>
                      <div className="font-display text-xl font-bold text-[#9E2A2B] mt-1">
                        {modalData.missed}
                      </div>
                    </div>
                  </div>

                  {/* Guidance */}
                  <div
                    className={`p-3.5 rounded-md border flex items-start gap-2.5 text-xs ${modalData.status === 'BELOW_THRESHOLD'
                        ? 'bg-terracotta-soft border-terracotta/40 text-[#9E2A2B]'
                        : 'bg-[#E9F2EA] border-[#C6DFCA] text-[#2D5A36]'
                      }`}
                  >
                    {modalData.status === 'BELOW_THRESHOLD' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{modalData.guidance}</span>
                  </div>

                  {/* Subject Attendance Calendar (Green = Present, Red = Absent) */}
                  {(() => {
                    const historyMap = {};
                    (modalData.history || []).forEach((rec) => {
                      const key = new Date(rec.date).toISOString().split('T')[0];
                      historyMap[key] = rec;
                    });
                    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                    const firstDay = new Date(calYear, calMonth - 1, 1).getDay();
                    const totalDays = new Date(calYear, calMonth, 0).getDate();
                    const cells = [];
                    for (let i = 0; i < firstDay; i++) cells.push(null);
                    for (let d = 1; d <= totalDays; d++) cells.push(d);
                    const monthLabel = new Date(calYear, calMonth - 1, 1).toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    });

                    return (
                      <div className="border border-sand rounded-lg p-4 bg-ivory/40">
                        <div className="flex items-center justify-between mb-3">
                          <div className="font-display text-xs font-semibold text-charcoal">
                            Attendance Calendar
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handlePrevCalMonth}
                              className="p-1 rounded border border-sand bg-white hover:bg-sand-light text-charcoal"
                              aria-label="Previous month"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-semibold text-charcoal min-w-[115px] text-center">
                              {monthLabel}
                            </span>
                            <button
                              type="button"
                              onClick={handleNextCalMonth}
                              className="p-1 rounded border border-sand bg-white hover:bg-sand-light text-charcoal"
                              aria-label="Next month"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-7 gap-1.5 mb-1.5">
                          {weekdays.map((w) => (
                            <div
                              key={w}
                              className="text-center text-[10px] font-semibold uppercase tracking-wider text-muted py-1"
                            >
                              {w}
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-7 gap-1.5">
                          {cells.map((day, idx) => {
                            if (!day) return <div key={`empty-${idx}`} className="h-9" />;
                            const dateKey = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                            const rec = historyMap[dateKey];
                            const isPresent = rec?.status === 'Present';
                            const isAbsent = rec?.status === 'Absent';

                            return (
                              <div
                                key={dateKey}
                                title={
                                  rec
                                    ? `${dateKey}: ${rec.status} (${rec.sessionLabel})`
                                    : `${dateKey}: No class`
                                }
                                className={`h-9 rounded-md border flex items-center justify-center text-xs font-semibold transition-colors ${isPresent
                                    ? 'bg-[#E9F2EA] border-[#86BA90] text-[#2D5A36]'
                                    : isAbsent
                                      ? 'bg-[#FBEAE8] border-[#E09B94] text-[#9E2A2B]'
                                      : 'bg-white border-sand/70 text-muted/70 font-normal'
                                  }`}
                              >
                                {day}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-4 mt-3 pt-2.5 border-t border-sand/70 text-[11px] text-muted">
                          <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#E9F2EA] border border-[#86BA90]" />
                            Present
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#FBEAE8] border border-[#E09B94]" />
                            Absent
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-white border border-sand" />
                            No Class
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
