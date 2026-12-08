import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  UserCheck,
  Users,
  BookOpen,
  Megaphone,
  Award,
  ArrowRight,
  Pin,
} from 'lucide-react';
import { adminService } from '../../services/api';
import LoadingState from '../../components/LoadingState';
import StatusBadge from '../../components/StatusBadge';

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getOverview()
      .then((res) => setData(res.data.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading admin dashboard..." />;

  const stats = data?.stats || {};
  const announcements = data?.recentAnnouncements || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-charcoal">Admin Overview</h1>
        <p className="text-xs text-muted mt-0.5">
          Real-time campus summary across students, faculty, attendance, and announcements
        </p>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-sand rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Total Students
            </span>
            <GraduationCap className="w-4 h-4 text-forest" />
          </div>
          <div className="font-display text-3xl font-bold text-charcoal mt-2">
            {stats.totalStudents ?? 0}
          </div>
          <p className="text-xs text-muted mt-1">{stats.activeStudents ?? 0} active enrolled</p>
        </div>

        <div className="bg-white border border-sand rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Students Present Today
            </span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display text-3xl font-bold text-emerald-700 mt-2">
            {stats.studentsPresentToday ?? 0}
          </div>
          <p className="text-xs text-muted mt-1">
            {stats.studentsMarkedToday ?? 0} marked today • {stats.studentsAbsentToday ?? 0} absent
          </p>
        </div>

        <div className="bg-white border border-sand rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Total Teachers
            </span>
            <Users className="w-4 h-4 text-forest" />
          </div>
          <div className="font-display text-3xl font-bold text-charcoal mt-2">
            {stats.totalTeachers ?? 0}
          </div>
          <p className="text-xs text-muted mt-1">Active faculty members</p>
        </div>

        <div className="bg-white border border-sand rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Classes & Subjects
            </span>
            <BookOpen className="w-4 h-4 text-forest" />
          </div>
          <div className="font-display text-3xl font-bold text-charcoal mt-2">
            {stats.totalClasses ?? 0}
          </div>
          <p className="text-xs text-muted mt-1">{stats.totalSubjects ?? 0} subjects offered</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/students"
          className="bg-white border border-sand rounded-lg p-4 hover:border-forest/50 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-sm font-semibold text-charcoal">Manage Students</div>
            <div className="text-xs text-muted mt-0.5">View, add, or edit student profiles</div>
          </div>
          <ArrowRight className="w-4 h-4 text-forest" />
        </Link>

        <Link
          to="/admin/teachers"
          className="bg-white border border-sand rounded-lg p-4 hover:border-forest/50 transition-colors flex items-center justify-between"
        >
          <div>
            <div className="text-sm font-semibold text-charcoal">Manage Teachers</div>
            <div className="text-xs text-muted mt-0.5">View or update faculty records</div>
          </div>
          <ArrowRight className="w-4 h-4 text-forest" />
        </Link>

        <Link
          to="/admin/marks"
          className="bg-white border border-sand rounded-lg p-4 hover:border-forest/50 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <Award className="w-4 h-4 text-forest" />
            <div>
              <div className="text-sm font-semibold text-charcoal">Marks & Exams</div>
              <div className="text-xs text-muted mt-0.5">Track & upload university marks</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-forest" />
        </Link>

        <Link
          to="/admin/announcements"
          className="bg-white border border-sand rounded-lg p-4 hover:border-forest/50 transition-colors flex items-center justify-between"
        >
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-4 h-4 text-forest" />
            <div>
              <div className="text-sm font-semibold text-charcoal">Announcements</div>
              <div className="text-xs text-muted mt-0.5">Publish notices to students & teachers</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-forest" />
        </Link>
      </div>

      {/* Recent Announcements */}
      <div className="bg-white border border-sand rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-sand flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-charcoal">Recent Announcements</h2>
          <Link to="/admin/announcements" className="text-xs font-semibold text-forest hover:underline">
            Manage All
          </Link>
        </div>
        {announcements.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted">No announcements published yet.</div>
        ) : (
          <div className="divide-y divide-sand/60">
            {announcements.map((ann) => (
              <div key={ann._id} className="px-6 py-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {ann.isPinned && <Pin className="w-3.5 h-3.5 text-forest" />}
                    <span className="text-sm font-semibold text-charcoal">{ann.title}</span>
                    <span className="px-2 py-0.5 rounded bg-ivory border border-sand text-[10px] font-semibold text-muted">
                      {ann.targetAudience}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-1 line-clamp-1">{ann.description}</p>
                </div>
                <StatusBadge status={ann.priority} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
