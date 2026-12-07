import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  ClipboardList,
  Megaphone,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  TrendingUp,
  Pin,
  Calendar,
  GraduationCap,
  Check,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  attendanceService,
  assignmentService,
  announcementService,
  performanceService,
} from '../services/api';
import LoadingState from '../components/LoadingState';

export default function Overview() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attendance, setAttendance] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [gradeCards, setGradeCards] = useState([]);
  const [openSem, setOpenSem] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      attendanceService.getOverview(),
      attendanceService.getSubjects(),
      assignmentService.getAll(),
      announcementService.getAll(),
      performanceService.getGradeCards(),
    ])
      .then(([attRes, subjRes, asgRes, annRes, gcRes]) => {
        if (!active) return;
        setAttendance(attRes.data.data);
        setSubjects(subjRes.data.data || []);
        setAssignments(asgRes.data.data || []);
        setAnnouncements(annRes.data.data || []);
        setGradeCards(gcRes.data.data || []);
      })
      .catch(() => {
        if (active) setError('Unable to load dashboard overview. Please refresh.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState message="Loading your academic overview..." />;
  if (error) {
    return (
      <div className="p-4 rounded-lg bg-terracotta-soft border border-terracotta/40 text-[#9E2A2B] text-sm">
        {error}
      </div>
    );
  }

  const firstName = (user?.name || 'Student').split(' ')[0];
  const hour = new Date().getHours();
  const greetingPrefix =
    hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';

  const overallPct = Math.round(attendance?.currentPercentage ?? 0);
  const isAboveTarget = (attendance?.currentPercentage ?? 0) >= 75;
  const pendingAssignments = assignments.filter((a) => a.computedStatus === 'Pending');
  const upcomingDeadlines = pendingAssignments.slice(0, 3);
  const latestAnnouncements = announcements.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Editorial Hero Greeting */}
      <div className="pt-1 pb-2">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal tracking-tight">
          {greetingPrefix} <span className="text-forest">{firstName}!</span>
        </h1>
      </div>

      {/* 3 Top Accent Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Overall Attendance */}
        <Link
          to="/attendance"
          className="bg-white border border-sand border-l-4 border-l-forest rounded-xl px-5 py-4 flex items-center justify-between hover:shadow-sm transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-terracotta-soft text-forest flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-serif text-2xl font-bold text-charcoal leading-none">
                {overallPct}%
              </div>
              <div className="text-xs text-muted mt-1">Overall Attendance</div>
            </div>
          </div>
          <TrendingUp className="w-5 h-5 text-[#2D5A36]" />
        </Link>

        {/* Pending Assignments */}
        <Link
          to="/assignments"
          className="bg-white border border-sand border-l-4 border-l-navybrand rounded-xl px-5 py-4 flex items-center justify-between hover:shadow-sm transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-navybrand-soft text-navybrand flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="font-serif text-2xl font-bold text-charcoal leading-none">
                {pendingAssignments.length}
              </div>
              <div className="text-xs text-muted mt-1">Pending Assignments</div>
            </div>
          </div>
          <div className="w-6 h-6 rounded-full border border-sand flex items-center justify-center text-muted">
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* New Announcements */}
        <Link
          to="/announcements"
          className="bg-white border border-sand border-l-4 border-l-[#C58B3C] rounded-xl px-5 py-4 flex items-center justify-between hover:shadow-sm transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-[#FBF3E4] text-[#8A5A19] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <div className="font-serif text-2xl font-bold text-charcoal leading-none">
                {announcements.length}
              </div>
              <div className="text-xs text-muted mt-1">New Announcements</div>
            </div>
          </div>
          <div className="w-6 h-6 rounded-full border border-sand flex items-center justify-center text-muted">
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </Link>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: My Subjects (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-sand rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-charcoal">My Subjects</h2>
            <Link
              to="/attendance"
              className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-sand/70">
            {subjects.map((subj) => {
              const pct = Math.round(subj.currentPercentage ?? 0);
              const below = (subj.currentPercentage ?? 0) < 75;
              return (
                <Link
                  key={subj._id}
                  to={`/attendance/${subj._id}`}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-ivory/60 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-charcoal truncate">{subj.name}</div>
                    <div className="text-xs text-muted mt-0.5">
                      {subj.teacher?.name || 'Faculty'}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                        below
                          ? 'bg-[#FBEAE8] text-[#9E2A2B]'
                          : 'bg-[#E9F2EA] text-[#2D5A36]'
                      }`}
                    >
                      {pct}%
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Maroon Highlight Attendance Card */}
          <Link
            to="/attendance"
            className="block bg-[#681820] hover:bg-[#5A141B] text-white rounded-xl p-6 transition-colors relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-white/85">Your Attendance</div>
                <div className="flex items-center gap-3 mt-2">
                  <span className="font-serif text-3xl font-bold leading-none">
                    {overallPct}%
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 text-white text-xs font-medium">
                    {isAboveTarget ? (
                      <>
                        Above 75% <Check className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      'Below 75%'
                    )}
                  </span>
                </div>
              </div>

              <GraduationCap className="w-12 h-12 text-white/25 shrink-0" />
            </div>
          </Link>

          {/* Upcoming Card */}
          <div className="bg-white border border-sand rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-charcoal">Upcoming</h2>
              <Link
                to="/assignments"
                className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-sand/70">
              {upcomingDeadlines.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted">
                  No upcoming assignment deadlines.
                </div>
              ) : (
                upcomingDeadlines.map((item) => (
                  <Link
                    key={item._id}
                    to={`/assignments/${item._id}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-ivory/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-md bg-ivory border border-sand text-charcoal flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-charcoal truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {new Date(item.deadline).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-md bg-[#FBEAE8] text-[#9E2A2B] text-[11px] font-medium shrink-0">
                      Assignment
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Latest Announcements Card */}
          <div className="bg-white border border-sand rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-sand flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-charcoal">
                Latest Announcements
              </h2>
              <Link
                to="/announcements"
                className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-sand/70">
              {latestAnnouncements.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted">
                  No recent announcements.
                </div>
              ) : (
                latestAnnouncements.map((ann) => (
                  <Link
                    key={ann._id}
                    to="/announcements"
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-ivory/60 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-forest mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-charcoal truncate">
                          {ann.title}
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">
                          {new Date(ann.publishedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>

                    {ann.isPinned && <Pin className="w-3.5 h-3.5 text-forest shrink-0" />}
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* View Grade Card Section */}
      <div className="bg-white border border-sand rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-terracotta-soft text-forest flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold text-charcoal">View Grade Card</h2>
              <p className="text-xs text-muted">
                Select a semester to view subject-wise grades, credits, SGPA, and CGPA
              </p>
            </div>
          </div>
        </div>

        {gradeCards.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted">
            No semester grade cards published yet.
          </div>
        ) : (
          <div className="divide-y divide-sand/70">
            {gradeCards.map((card) => {
              const isOpen = openSem === card.semester;
              return (
                <div key={card._id}>
                  <button
                    type="button"
                    onClick={() => setOpenSem(isOpen ? null : card.semester)}
                    className="w-full px-6 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-ivory/60 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-display text-sm font-semibold text-charcoal">
                        Semester {card.semester}
                      </span>
                      {card.academicYear && (
                        <span className="text-[11px] text-muted">({card.academicYear})</span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-md bg-ivory border border-sand text-xs font-semibold text-charcoal">
                        SGPA: <span className="text-forest">{card.sgpa.toFixed(2)}</span>
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-sage-soft border border-sage/40 text-xs font-semibold text-charcoal">
                        CGPA: <span className="text-forest">{card.cgpa.toFixed(2)}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-muted transition-transform ${
                          isOpen ? 'rotate-180 text-forest' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 bg-ivory/40 border-t border-sand/60">
                      <div className="bg-white border border-sand rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead className="bg-ivory text-muted text-[11px] uppercase tracking-wider border-b border-sand">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Subject Code</th>
                              <th className="px-4 py-2.5 font-semibold">Subject Name</th>
                              <th className="px-4 py-2.5 font-semibold text-center">Credits</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-sand/60">
                            {card.subjects.map((sub, idx) => (
                              <tr key={idx} className="hover:bg-ivory/40">
                                <td className="px-4 py-2.5 font-semibold text-forest whitespace-nowrap">
                                  {sub.subjectCode}
                                </td>
                                <td className="px-4 py-2.5 text-charcoal">{sub.subjectName}</td>
                                <td className="px-4 py-2.5 text-center text-muted">
                                  {sub.credits}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <span className="px-2.5 py-0.5 rounded-md bg-[#E9F2EA] text-[#2D5A36] text-xs font-semibold">
                                    {sub.grade}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
