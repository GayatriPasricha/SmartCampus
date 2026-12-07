import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileCheck2,
  BookOpen,
  ArrowRight,
  Calendar,
  Megaphone,
  Pin,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { teacherService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const hrs = Math.floor(diffMs / (1000 * 60 * 60));
  if (hrs < 1) return 'Just now';
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function deadlineTag(dateStr) {
  const diffDays = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays} days`;
}

export default function TeacherOverview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    teacherService
      .getOverview()
      .then((res) => setData(res.data.data))
      .catch(() => setError('Unable to load teacher dashboard overview.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading teacher dashboard..." />;
  if (error) {
    return (
      <div className="p-4 rounded-lg bg-terracotta-soft border border-terracotta/40 text-[#9E2A2B] text-sm">
        {error}
      </div>
    );
  }

  const hour = new Date().getHours();
  const greetingPrefix =
    hour < 12 ? 'Good morning,' : hour < 17 ? 'Good afternoon,' : 'Good evening,';

  const stats = data?.stats || {
    totalClasses: 0,
    submissionsToReview: 0,
    activeAssignments: 0,
  };

  return (
    <div className="space-y-6">
      {/* Editorial Hero Greeting */}
      <div className="pt-1 pb-2">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal tracking-tight">
          {greetingPrefix} <span className="text-forest">{user?.name}!</span>
        </h1>
      </div>

      {/* 3 Stat Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/teacher/classes"
          className="bg-white border border-sand border-l-4 border-l-forest rounded-xl px-5 py-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
        >
          <div className="w-11 h-11 rounded-full bg-terracotta-soft text-forest flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-bold text-charcoal leading-none">
              {stats.totalClasses}
            </div>
            <div className="text-xs text-muted mt-1">Total Classes</div>
          </div>
        </Link>

        <Link
          to="/teacher/assignments"
          className="bg-white border border-sand border-l-4 border-l-[#C58B3C] rounded-xl px-5 py-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
        >
          <div className="w-11 h-11 rounded-full bg-[#FBF3E4] text-[#8A5A19] flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-bold text-charcoal leading-none">
              {stats.submissionsToReview}
            </div>
            <div className="text-xs text-muted mt-1">Submissions to Review</div>
          </div>
        </Link>

        <Link
          to="/teacher/assignments"
          className="bg-white border border-sand border-l-4 border-l-navybrand rounded-xl px-5 py-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
        >
          <div className="w-11 h-11 rounded-full bg-navybrand-soft text-navybrand flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="font-serif text-2xl font-bold text-charcoal leading-none">
              {stats.activeAssignments}
            </div>
            <div className="text-xs text-muted mt-1">Active Assignments</div>
          </div>
        </Link>
      </div>

      {/* Lower 2x2 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Assigned Classes */}
        <div className="bg-white border border-sand rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-charcoal">My Classes</h2>
            <Link
              to="/teacher/classes"
              className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-sand/70">
            {!data?.classes?.length ? (
              <div className="p-6 text-center text-xs text-muted">No classes assigned yet.</div>
            ) : (
              data.classes.map((c) => (
                <div
                  key={c._id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 border-l-2 border-l-forest/70"
                >
                  <div>
                    <div className="text-sm font-semibold text-charcoal">
                      {c.subject?.name}
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {c.classGroup?.name} &bull; Sem {c.classGroup?.semester} (
                      {c.classGroup?.specialization?.code}) &bull; {c.subject?.code}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-terracotta-soft text-[#9E2A2B] text-[11px] font-medium shrink-0">
                    {c.subject?.credits} Credits
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Submissions */}
        <div className="bg-white border border-sand rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-charcoal">Recent Submissions</h2>
            <Link
              to="/teacher/assignments"
              className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-sand/70">
            {!data?.recentSubmissions?.length ? (
              <div className="p-6 text-center text-xs text-muted">No submissions yet.</div>
            ) : (
              data.recentSubmissions.map((sub) => {
                const stuInitials = (sub.student?.name || 'ST')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <div
                    key={sub._id}
                    className="px-5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-navybrand-soft text-navybrand text-xs font-semibold flex items-center justify-center shrink-0">
                        {stuInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-charcoal truncate">
                          {sub.student?.name}{' '}
                          <span className="font-normal text-muted">
                            ({sub.student?.rollNumber})
                          </span>
                        </div>
                        <div className="text-[11px] text-muted truncate">
                          {sub.assignment?.title} &bull; {timeAgo(sub.submittedAt)}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={sub.status} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-white border border-sand rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-charcoal">Upcoming Deadlines</h2>
            <Link
              to="/teacher/assignments"
              className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-sand/70">
            {!data?.upcomingDeadlines?.length ? (
              <div className="p-6 text-center text-xs text-muted">
                No ongoing assignment deadlines.
              </div>
            ) : (
              data.upcomingDeadlines.map((asg) => {
                const tag = deadlineTag(asg.deadline);
                const urgent = tag === 'Today' || tag === 'Tomorrow';
                return (
                  <div
                    key={asg._id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-md bg-ivory border border-sand text-forest flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-charcoal truncate">
                          {asg.title}
                        </div>
                        <div className="text-[11px] text-muted mt-0.5">
                          Due:{' '}
                          {new Date(asg.deadline).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${urgent
                          ? 'bg-[#FBEAE8] text-[#9E2A2B]'
                          : 'bg-navybrand-soft text-navybrand'
                        }`}
                    >
                      {tag}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Announcements */}
        <div className="bg-white border border-sand rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-sand flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-charcoal">Announcements</h2>
            <Link
              to="/teacher/announcements"
              className="text-xs font-medium text-charcoal hover:text-forest inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-sand/70">
            {!data?.announcements?.length ? (
              <div className="p-6 text-center text-xs text-muted">No announcements yet.</div>
            ) : (
              data.announcements.map((ann) => (
                <div
                  key={ann._id}
                  className="px-5 py-3.5 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-terracotta-soft text-forest flex items-center justify-center shrink-0 mt-0.5">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {ann.isPinned && <Pin className="w-3 h-3 text-forest shrink-0" />}
                        <span className="text-xs font-semibold text-charcoal truncate">
                          {ann.title}
                        </span>
                      </div>
                      <p className="text-xs text-muted mt-0.5 line-clamp-2">{ann.description}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-muted whitespace-nowrap shrink-0">
                    {new Date(ann.publishedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
