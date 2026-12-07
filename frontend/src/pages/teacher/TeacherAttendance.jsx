import React, { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, AlertCircle } from 'lucide-react';
import { teacherService } from '../../services/api';
import LoadingState from '../../components/LoadingState';

export default function TeacherAttendance() {
  const [classes, setClasses] = useState([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const [roster, setRoster] = useState([]);
  const [showRoster, setShowRoster] = useState(false);

  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    teacherService
      .getClasses()
      .then((res) => {
        const list = res.data.data || [];
        setClasses(list);
        if (list.length > 0) {
          setSelectedOfferingId(list[0]._id);
        }
      })
      .catch(() => setErrorMsg('Failed to load your assigned classes.'))
      .finally(() => setLoadingClasses(false));
  }, []);

  const handleLoadStudents = (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!selectedOfferingId || !date) {
      setErrorMsg('Please select both a class and a date.');
      return;
    }

    setLoadingRoster(true);
    setShowRoster(true);
    teacherService
      .getAttendanceForDate({
        offeringId: selectedOfferingId,
        date,
      })
      .then((res) => {
        setRoster(res.data.data?.roster || []);
      })
      .catch((err) => {
        setErrorMsg(err.response?.data?.message || 'Unable to load student list.');
        setRoster([]);
      })
      .finally(() => setLoadingRoster(false));
  };

  const handleStatusChange = (studentId, newStatus) => {
    setRoster((prev) =>
      prev.map((s) => (s._id === studentId ? { ...s, status: newStatus } : s))
    );
  };

  const handleSaveAttendance = async () => {
    setSuccessMsg('');
    setErrorMsg('');
    setSaving(true);

    try {
      const payload = {
        offeringId: selectedOfferingId,
        date,
        records: roster.map((s) => ({
          studentId: s._id,
          status: s.status,
        })),
      };
      const res = await teacherService.markAttendance(payload);
      setSuccessMsg(res.data.message || 'Attendance saved successfully.');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingClasses) return <LoadingState message="Loading classes..." />;

  const presentCount = roster.filter((s) => s.status === 'Present').length;
  const absentCount = roster.length - presentCount;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Mark Attendance</h1>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-md bg-terracotta-soft border border-terracotta/40 text-xs text-[#9E2A2B] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-md bg-[#E9F2EA] border border-[#C6DFCA] text-xs text-[#2D5A36] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {successMsg}
        </div>
      )}

      {/* Selection Form */}
      <form
        onSubmit={handleLoadStudents}
        className="bg-white border border-sand rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-charcoal mb-1.5">
            Select Class
          </label>
          <select
            value={selectedOfferingId}
            onChange={(e) => {
              setSelectedOfferingId(e.target.value);
              setShowRoster(false);
              setSuccessMsg('');
            }}
            className="w-full px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
            required
          >
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.subject?.code} — {c.subject?.name} (Class {c.classGroup?.name})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-charcoal mb-1.5">
            Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setShowRoster(false);
              setSuccessMsg('');
            }}
            className="w-full px-3 py-2 text-xs bg-ivory border border-sand rounded-md text-charcoal focus:outline-none focus:border-forest"
            required
          />
        </div>

        <div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-forest hover:bg-forest-hover text-white text-xs font-semibold rounded-md transition-colors"
          >
            <CalendarCheck2 className="w-4 h-4" />
            Mark Attendance
          </button>
        </div>
      </form>

      {/* Student Roster Table */}
      {showRoster && (
        <div className="bg-white border border-sand rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-sand bg-ivory/50 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-charcoal">
                Student List ({roster.length})
              </h2>
              <p className="text-[11px] text-muted mt-0.5">
                Date: <strong className="text-charcoal">{date}</strong> &bull; Present:{' '}
                <strong className="text-[#2D5A36]">{presentCount}</strong> &bull; Absent:{' '}
                <strong className="text-[#9E2A2B]">{absentCount}</strong>
              </p>
            </div>

            {roster.length > 0 && (
              <button
                type="button"
                onClick={handleSaveAttendance}
                disabled={saving}
                className="px-4 py-2 bg-forest hover:bg-forest-hover disabled:opacity-60 text-white text-xs font-semibold rounded-md transition-colors"
              >
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            )}
          </div>

          {loadingRoster ? (
            <LoadingState message="Loading students..." />
          ) : roster.length === 0 ? (
            <div className="p-10 text-center text-xs text-muted">
              No students found for this class.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory text-muted text-xs uppercase tracking-wider border-b border-sand">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Roll Number</th>
                    <th className="px-6 py-3 font-semibold">Student Name</th>
                    <th className="px-6 py-3 font-semibold text-center">Subject Attendance %</th>
                    <th className="px-6 py-3 font-semibold text-right">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/60">
                  {roster.map((stu) => {
                    const liveAttended =
                      (stu.baseAttended || 0) + (stu.status === 'Present' ? 1 : 0);
                    const liveConducted = (stu.baseConducted || 0) + 1;
                    const livePct = parseFloat(((liveAttended / liveConducted) * 100).toFixed(1));
                    const below = livePct < 75;

                    return (
                      <tr key={stu._id} className="hover:bg-ivory/40">
                        <td className="px-6 py-3 font-semibold text-forest whitespace-nowrap">
                          {stu.rollNumber}
                        </td>
                        <td className="px-6 py-3 font-medium text-charcoal">{stu.name}</td>
                        <td className="px-6 py-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${below
                                ? 'bg-[#FBEAE8] text-[#9E2A2B]'
                                : 'bg-[#E9F2EA] text-[#2D5A36]'
                              }`}
                          >
                            {livePct}% ({liveAttended}/{liveConducted})
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <select
                            value={stu.status}
                            onChange={(e) => handleStatusChange(stu._id, e.target.value)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md border focus:outline-none ${stu.status === 'Present'
                                ? 'bg-[#E9F2EA] border-[#86BA90] text-[#2D5A36]'
                                : 'bg-[#FBEAE8] border-[#E09B94] text-[#9E2A2B]'
                              }`}
                          >
                            <option value="Present">Present</option>
                            <option value="Absent">Absent</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
