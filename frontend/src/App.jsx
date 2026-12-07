import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import TeacherLayout from './layouts/TeacherLayout';

import Login from './pages/Login';
import Overview from './pages/Overview';
import Attendance from './pages/Attendance';
import SubjectAttendance from './pages/SubjectAttendance';
import Assignments from './pages/Assignments';
import AssignmentDetail from './pages/AssignmentDetail';
import StudyMaterials from './pages/StudyMaterials';
import Announcements from './pages/Announcements';
import Complaints from './pages/Complaints';
import Performance from './pages/Performance';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

import TeacherOverview from './pages/teacher/TeacherOverview';
import TeacherClasses from './pages/teacher/TeacherClasses';
import TeacherAttendance from './pages/teacher/TeacherAttendance';
import TeacherAssignments from './pages/teacher/TeacherAssignments';
import TeacherMaterials from './pages/teacher/TeacherMaterials';
import TeacherMarks from './pages/teacher/TeacherMarks';
import TeacherProfile from './pages/teacher/TeacherProfile';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Student Portal Routes */}
          <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Overview />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/attendance/:subjectId" element={<SubjectAttendance />} />
              <Route path="/assignments" element={<Assignments />} />
              <Route path="/assignments/:id" element={<AssignmentDetail />} />
              <Route path="/materials" element={<StudyMaterials />} />
              <Route path="/announcements" element={<Announcements />} />
              <Route path="/complaints" element={<Complaints />} />
              <Route path="/performance" element={<Performance />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Teacher Portal Routes */}
          <Route element={<ProtectedRoute allowedRoles={['TEACHER']} />}>
            <Route element={<TeacherLayout />}>
              <Route path="/teacher" element={<Navigate to="/teacher/dashboard" replace />} />
              <Route path="/teacher/dashboard" element={<TeacherOverview />} />
              <Route path="/teacher/classes" element={<TeacherClasses />} />
              <Route path="/teacher/attendance" element={<TeacherAttendance />} />
              <Route path="/teacher/assignments" element={<TeacherAssignments />} />
              <Route path="/teacher/materials" element={<TeacherMaterials />} />
              <Route path="/teacher/announcements" element={<Announcements />} />
              <Route path="/teacher/marks" element={<TeacherMarks />} />
              <Route path="/teacher/profile" element={<TeacherProfile />} />
              <Route path="/teacher/settings" element={<Settings />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
