/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  getTeachers, saveTeachers, getAttendance, saveAttendance 
} from './data';
import { Teacher, AttendanceRecord } from './types';
import TeacherInterface from './components/TeacherInterface';
import AdminPanel from './components/AdminPanel';
import { ShieldAlert, BookOpen, CheckSquare, Settings2, Lock } from 'lucide-react';

export default function App() {
  // Central State initialized from LocalStorage
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>([]);
  const [currentRole, setCurrentRole] = useState<'teacher' | 'admin'>('teacher');
  const [loading, setLoading] = useState(true);

  // Load from LocalStorage once on mount
  useEffect(() => {
    setTeachers(getTeachers());
    setAttendanceLogs(getAttendance());
    setLoading(false);
  }, []);

  // 1. Log a new Attendance Record (Check-in)
  const handleLogRecord = (newRecord: AttendanceRecord) => {
    const updated = [newRecord, ...attendanceLogs];
    setAttendanceLogs(updated);
    saveAttendance(updated);
  };

  // 2. Update an existing Attendance Record (Check-out)
  const handleUpdateRecord = (updatedRecord: AttendanceRecord) => {
    const updated = attendanceLogs.map(log => 
      log.attendance_id === updatedRecord.attendance_id ? updatedRecord : log
    );
    setAttendanceLogs(updated);
    saveAttendance(updated);
  };

  // 3. Add Teacher tomaster directory
  const handleAddTeacher = (newTeacher: Teacher) => {
    const updated = [...teachers, newTeacher];
    setTeachers(updated);
    saveTeachers(updated);
  };

  // 4. Edit Teacher details
  const handleEditTeacher = (updatedTeacher: Teacher) => {
    const updated = teachers.map(t => 
      t.teacher_id === updatedTeacher.teacher_id ? updatedTeacher : t
    );
    setTeachers(updated);
    saveTeachers(updated);

    // Also update denormalized names in historical logs for consistency
    const updatedLogs = attendanceLogs.map(log => {
      if (log.teacher_id === updatedTeacher.teacher_id) {
        return {
          ...log,
          teacher_name: updatedTeacher.teacher_name,
          department: updatedTeacher.department
        };
      }
      return log;
    });
    setAttendanceLogs(updatedLogs);
    saveAttendance(updatedLogs);
  };

  // 5. Delete Teacher from master list
  const handleDeleteTeacher = (teacherId: string) => {
    if (window.confirm("Are you sure you want to remove this teacher from the directory? Previously recorded attendance logs will remain, but the profile will no longer appear in the dropdown.")) {
      const updated = teachers.filter(t => t.teacher_id !== teacherId);
      setTeachers(updated);
      saveTeachers(updated);
    }
  };

  // 6. Clear Logs tool helper
  const handleClearLogs = () => {
    if (window.confirm("CRITICAL WARNING: This will permanently delete all school attendance registry history logs. This action cannot be undone! Proceed?")) {
      setAttendanceLogs([]);
      saveAttendance([]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center space-y-3 font-mono text-xs">
        <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-slate-400">LOADING SHIFTS REGISTRY DATABASE...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between selection:bg-indigo-150" id="main-application-frame">
      
      {/* Universal Header with Role selector */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-150/80 dark:border-slate-800/80 px-4 py-3 print:hidden" id="app-navigation-header">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          
          {/* Logo and Brand context */}
          <div className="flex items-center space-x-3" id="brand-panel">
            <div className="h-9 w-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-extrabold shadow-sm md:scale-105">
              <span>🔲</span>
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-slate-900 dark:text-zinc-50 uppercase font-sans">
                School registry system
              </h1>
              <p className="text-[10px] text-zinc-500 font-medium tracking-wide">
                Teacher attendance • shift verification
              </p>
            </div>
          </div>

          {/* Role selector switches */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl self-stretch sm:self-center border border-slate-200/50" id="role-workspace-toggle">
            <button
              onClick={() => setCurrentRole('teacher')}
              className={`flex items-center justify-center space-x-1.5 px-4 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                currentRole === 'teacher'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-zinc-500 hover:text-slate-900'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>Teacher Mode</span>
            </button>
            <button
              onClick={() => setCurrentRole('admin')}
              className={`flex items-center justify-center space-x-1.5 px-4 py-2 text-xs font-black rounded-lg transition-all cursor-pointer ${
                currentRole === 'admin'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-zinc-500 hover:text-slate-900'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin Dashboard</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-6" id="workspace-container">
        
        {/* Dynamic workspace renderer */}
        {currentRole === 'teacher' ? (
          <div className="max-w-2xl mx-auto" id="teacher-interactive-workspace">
            <TeacherInterface
              teachers={teachers}
              attendanceLogs={attendanceLogs}
              onLogRecord={handleLogRecord}
              onUpdateRecord={handleUpdateRecord}
            />
          </div>
        ) : (
          <div className="animate-fadeIn" id="admin-interactive-dashboard">
            <div className="bg-slate-900 text-white rounded-xl ps-4 pe-2 py-1.5 flex items-center justify-between mb-4 border border-slate-700 font-mono text-[9px] print:hidden">
              <span className="flex items-center space-x-1">
                <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-pulse" />
                <span>ADMIN ROOT SESSION SECURED</span>
              </span>
              <span className="opacity-60">[SECURE_BROWSER_STATE]</span>
            </div>
            
            <AdminPanel
              teachers={teachers}
              attendanceLogs={attendanceLogs}
              onAddTeacher={handleAddTeacher}
              onEditTeacher={handleEditTeacher}
              onDeleteTeacher={handleDeleteTeacher}
              onClearLogs={handleClearLogs}
            />
          </div>
        )}

      </main>

      {/* Footer copyright */}
      <footer className="border-t border-slate-100 dark:border-slate-800/40 bg-zinc-50/50 dark:bg-slate-950 py-4 px-4 text-center text-[10px] text-slate-400/80 font-mono tracking-wider print:hidden" id="app-footer">
        TEACHER ATTENDANCE SYSTEM • RELATIONAL ACCOUNT LEDGER LOGS • RUNTIME V3.5
      </footer>

    </div>
  );
}
