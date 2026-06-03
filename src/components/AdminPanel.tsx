/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Users, Calendar, Download, FileText, UserPlus, Trash2, Edit3, 
  Search, Filter, ChevronRight, UserMinus, Plus, RefreshCw, X
} from 'lucide-react';
import { Teacher, AttendanceRecord, ShiftType } from '../types';

interface AdminPanelProps {
  teachers: Teacher[];
  attendanceLogs: AttendanceRecord[];
  onAddTeacher: (teacher: Teacher) => void;
  onEditTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (teacherId: string) => void;
  onClearLogs: () => void;
}

export default function AdminPanel({
  teachers,
  attendanceLogs,
  onAddTeacher,
  onEditTeacher,
  onDeleteTeacher,
  onClearLogs
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'attendance' | 'directory'>('attendance');
  
  // Filtering States for Attendance logs
  const [searchQuery, setSearchQuery] = useState('');
  const [filterShift, setFilterShift] = useState<string>('All');
  const [filterPeriod, setFilterPeriod] = useState<'daily' | 'monthly' | 'yearly' | 'all'>('all');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState('2026-06');
  const [selectedYear, setSelectedYear] = useState('2026');

  // Teacher Directory Form States
  const [isAddingTeacher, setIsAddingTeacher] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherDept, setNewTeacherDept] = useState('');

  // Signature Zoom Modal State
  const [zoomSignature, setZoomSignature] = useState<string | null>(null);

  // 1. Process Attendance Filter Calculations
  const filteredLogs = attendanceLogs.filter((log, idx) => {
    // Search query constraint (Matches Name, ID or Department)
    const matchesSearch = 
      log.teacher_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.teacher_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.department.toLowerCase().includes(searchQuery.toLowerCase());

    // Shift filter constraint
    const matchesShift = filterShift === 'All' || log.shift === filterShift;

    // Period constraint filter
    let matchesPeriod = true;
    const logDate = new Date(log.check_in);
    const logDateStr = log.check_in.split('T')[0];

    if (filterPeriod === 'daily') {
      matchesPeriod = logDateStr === selectedDate;
    } else if (filterPeriod === 'monthly') {
      const logMonth = log.check_in.slice(0, 7); // "YYYY-MM"
      matchesPeriod = logMonth === selectedMonth;
    } else if (filterPeriod === 'yearly') {
      const logYear = log.check_in.slice(0, 4); // "YYYY"
      matchesPeriod = logYear === selectedYear;
    }

    return matchesSearch && matchesShift && matchesPeriod;
  }).sort((a,b) => new Date(b.check_in).getTime() - new Date(a.check_in).getTime()); // Latest first

  // Helper formats for logs displaying in local browser time
  const formatDateTime = (isoString: string | null) => {
    if (!isoString) return '--:--';
    const dateObj = new Date(isoString);
    return dateObj.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // 2. Export functions
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) {
      alert("No attendance records to export under current filters.");
      return;
    }

    // Construct the standard spreadsheet CSV string
    const headers = ["No.", "Teacher ID", "Teacher Name", "Department", "Shift", "Check-In Timestamp", "Check-Out Timestamp"];
    const rows = filteredLogs.map((log, i) => [
      i + 1,
      `"${log.teacher_id}"`,
      `"${log.teacher_name}"`,
      `"${log.department}"`,
      log.shift,
      log.check_in,
      log.check_out || "Still Active"
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    // Client-side download trigger
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Teacher_Attendance_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintPDF = () => {
    window.print();
  };

  // 3. Teacher Directory Crud handlers
  const handleCreateTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim() || !newTeacherDept.trim()) return;

    // Generate unique numerical high-index Txxxx
    const currentMaxIdNum = teachers.reduce((max, t) => {
      const num = parseInt(t.teacher_id.replace(/\D/g, ''), 10);
      return !isNaN(num) && num > max ? num : max;
    }, 1000);

    const generatedId = `T${currentMaxIdNum + 1}`;

    const newTeacher: Teacher = {
      teacher_id: generatedId,
      teacher_name: newTeacherName.trim(),
      department: newTeacherDept.trim()
    };

    onAddTeacher(newTeacher);
    setNewTeacherName('');
    setNewTeacherDept('');
    setIsAddingTeacher(false);
  };

  const handleSaveEditTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher || !newTeacherName.trim() || !newTeacherDept.trim()) return;

    const updated: Teacher = {
      ...editingTeacher,
      teacher_name: newTeacherName.trim(),
      department: newTeacherDept.trim()
    };

    onEditTeacher(updated);
    setEditingTeacher(null);
    setNewTeacherName('');
    setNewTeacherDept('');
  };

  const startEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setNewTeacherName(teacher.teacher_name);
    setNewTeacherDept(teacher.department);
    setIsAddingTeacher(false);
  };

  // Today stats calculations for the top metric blocks
  const todayStrStr = new Date().toISOString().split('T')[0];
  const logsToday = attendanceLogs.filter(log => log.check_in.startsWith(todayStrStr));
  const activeCount = logsToday.filter(log => log.check_out === null).length;
  const completedCount = logsToday.filter(log => log.check_out !== null).length;
  const attendancePercentage = teachers.length > 0 
    ? Math.round((logsToday.filter((v,i,a) => a.findIndex(t => t.teacher_id === v.teacher_id) === i).length / teachers.length) * 100)
    : 0;

  return (
    <div className="space-y-6" id="admin-management-panel">
      
      {/* Overview stats layout */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden" id="analytics-grid">
        
        {/* Today attendance rate */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-sm" id="stat-attendance-rate">
          <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-xl text-indigo-600 dark:text-indigo-400">
            <span className="text-xl font-bold">🎯</span>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Attendance Rate</p>
            <p className="text-xl font-extrabold text-slate-800 dark:text-slate-100 font-sans">{attendancePercentage}%</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Who registered today</p>
          </div>
        </div>

        {/* Master teacher count */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-sm" id="stat-teachers-count">
          <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Instructors Roster</p>
            <p className="text-xl font-extrabold text-slate-800 dark:text-slate-100 font-sans">{teachers.length}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Active profiles in database</p>
          </div>
        </div>

        {/* Checked-In Today */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-sm" id="stat-active-sessions">
          <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl text-emerald-600 dark:text-emerald-400">
            <span className="text-xl font-bold">✓</span>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">Checked-In Today</p>
            <p className="text-xl font-extrabold text-slate-800 dark:text-slate-100 font-sans">{logsToday.length}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">{completedCount} shifts fully completed</p>
          </div>
        </div>

        {/* Active Overtime / Needs Checkout */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-2xl flex items-center space-x-4 shadow-sm" id="stat-pending-checkout">
          <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-xl text-amber-600 dark:text-amber-400">
            <span className="text-xl font-bold">⏳</span>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">In-Progress Shifts</p>
            <p className="text-xl font-extrabold text-slate-800 dark:text-slate-100 font-sans">{activeCount}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Awaiting Checkout stamp</p>
          </div>
        </div>

      </div>

      {/* Admin Central Dashboard Frame */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden" id="dashboard-deck">
        
        {/* Tab Swappers and Tools Bar */}
        <div className="bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden" id="tab-toolbar">
          
          <div className="flex bg-slate-200/60 dark:bg-slate-800 p-1 rounded-xl self-start" id="view-tabs">
            <button
              onClick={() => setActiveTab('attendance')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'attendance'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              📊 Attendance Registry Logs
            </button>
            <button
              onClick={() => setActiveTab('directory')}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === 'directory'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              👨‍🏫 Masters Directory ({teachers.length})
            </button>
          </div>

          {activeTab === 'attendance' && (
            <div className="flex items-center space-x-2" id="attendance-data-tools">
              <button
                type="button"
                id="btn-export-csv"
                onClick={handleExportCSV}
                className="flex items-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-3 py-2 rounded-xl text-xs font-bold text-indigo-700 dark:text-indigo-300 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Excel (CSV)</span>
              </button>
              <button
                type="button"
                id="btn-export-pdf"
                onClick={handlePrintPDF}
                className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 transition"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Print PDF Report</span>
              </button>
            </div>
          )}

        </div>

        {/* Tab 1: Attendance registry spreadsheet */}
        {activeTab === 'attendance' && (
          <div className="p-6 md:p-8 space-y-6" id="attendance-tab-content">
            
            {/* Filter Matrix Controls, Hidden on Printing */}
            <div className="bg-slate-50/50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-4 print:hidden" id="filters-panel">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                {/* Search Text (ID or name) */}
                <div className="relative" id="filter-search-box">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Search className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="text"
                    placeholder="Search by Teacher, ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Shift Filter dropdown */}
                <div className="relative">
                  <select
                    value={filterShift}
                    onChange={(e) => setFilterShift(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none"
                  >
                    <option value="All">All Shifts Calendar</option>
                    <option value="Morning">Morning Shift Only</option>
                    <option value="Afternoon">Afternoon Shift Only</option>
                  </select>
                </div>

                {/* Timing Period filters type */}
                <div className="relative">
                  <select
                    value={filterPeriod}
                    onChange={(e) => setFilterPeriod(e.target.value as any)}
                    className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none"
                  >
                    <option value="all">All Dates Historical Records</option>
                    <option value="daily">Daily Lookup</option>
                    <option value="monthly">Monthly Reports</option>
                    <option value="yearly">Yearly Payroll Range</option>
                  </select>
                </div>

                {/* Dynamic Period Inputs depending on Selection */}
                <div className="relative" id="period-context-picker">
                  {filterPeriod === 'all' && (
                    <div className="text-center py-2.5 text-[11px] font-mono text-slate-400 border border-slate-100 bg-slate-100/50 rounded-lg">
                      Showing complete record trail
                    </div>
                  )}
                  {filterPeriod === 'daily' && (
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200/50 rounded-xl text-xs font-mono text-zinc-700"
                    />
                  )}
                  {filterPeriod === 'monthly' && (
                    <input
                      type="month"
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200/50 rounded-xl text-xs font-mono text-zinc-700"
                    />
                  )}
                  {filterPeriod === 'yearly' && (
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200/50 rounded-xl text-xs font-mono text-zinc-700"
                    >
                      <option value="2026">2026</option>
                      <option value="2025">2025</option>
                      <option value="2024">2024</option>
                    </select>
                  )}
                </div>

              </div>
            </div>

            {/* Attendance Spreadsheet Display Ledger */}
            <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-2xl" id="attendance-table-container">
              <table className="w-full text-left border-collapse" id="attendance-grid-table">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 font-mono text-[10px] tracking-wider border-b border-slate-100 dark:border-slate-800 uppercase">
                    <th className="py-4 px-5 font-bold">No.</th>
                    <th className="py-4 px-5 font-bold">Teacher Name / ID</th>
                    <th className="py-4 px-5 font-bold">Department</th>
                    <th className="py-4 px-5 font-bold">Shift</th>
                    <th className="py-4 px-5 font-bold">Check-In Time</th>
                    <th className="py-4 px-5 font-bold">Check-Out Time</th>
                    <th className="py-4 px-5 font-bold">Digital Signature</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {filteredLogs.length > 0 ? (
                    filteredLogs.map((log, index) => (
                      <tr 
                        key={log.attendance_id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* No. (Index) */}
                        <td className="py-4 px-5 font-mono text-slate-400 font-semibold">
                          {index + 1}
                        </td>

                        {/* Name & ID */}
                        <td className="py-4 px-5">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              {log.teacher_name}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {log.teacher_id}
                            </span>
                          </div>
                        </td>

                        {/* Department */}
                        <td className="py-4 px-5 font-medium text-slate-600 dark:text-slate-300">
                          {log.department}
                        </td>

                        {/* Shift label */}
                        <td className="py-4 px-5">
                          <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            log.shift === 'Morning'
                              ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/10'
                              : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/10'
                          }`}>
                            <span>{log.shift === 'Morning' ? '☼' : '☾'}</span>
                            <span>{log.shift}</span>
                          </span>
                        </td>

                        {/* Check-In */}
                        <td className="py-4 px-5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {formatDateTime(log.check_in)}
                        </td>

                        {/* Check-Out */}
                        <td className="py-4 px-5 font-mono text-[11px]">
                          {log.check_out ? (
                            <span className="text-zinc-650 dark:text-zinc-400 font-medium">
                              {formatDateTime(log.check_out)}
                            </span>
                          ) : (
                            <span className="italic text-slate-400 flex items-center space-x-1">
                              <span className="h-1.5 w-1.5 bg-rose-500 rounded-full animate-ping" />
                              <span>Still Checked In</span>
                            </span>
                          )}
                        </td>

                        {/* Signature preview */}
                        <td className="py-4 px-5">
                          {log.signature_url ? (
                            <button
                              type="button"
                              onClick={() => setZoomSignature(log.signature_url)}
                              className="group cursor-zoom-in bg-slate-50 dark:bg-slate-800 p-1.5 rounded border border-slate-100 dark:border-slate-700 transition hover:border-indigo-400 focus:outline-none block"
                              title="Click to double-size zoom signature"
                            >
                              <img
                                src={log.signature_url}
                                alt="Signature"
                                referrerPolicy="no-referrer"
                                className="h-8 w-auto max-w-[120px] object-contain text-[9px] text-slate-400 group-hover:scale-105 transition"
                              />
                            </button>
                          ) : (
                            <span className="italic text-slate-300">No Signature</span>
                          )}
                        </td>

                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400 dark:text-slate-500 font-mono">
                        No attendance records matches filter parameters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Registry log metadata counts */}
            <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 px-2" id="ledger-metadata">
              <span>Showing: {filteredLogs.length} verified registers</span>
              <button
                type="button"
                onClick={onClearLogs}
                className="text-rose-400 hover:text-rose-600 transition uppercase text-[10px]"
              >
                Clear all historical ledger
              </button>
            </div>

          </div>
        )}

        {/* Tab 2: Master list profiles dashboard (Teacher Management) */}
        {activeTab === 'directory' && (
          <div className="p-6 md:p-8 space-y-6" id="teachers-roster-tab">
            
            {/* Quick addition button or status banner */}
            <div className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800" id="dir-headbar">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-100 uppercase tracking-wide block">Roster directory list</span>
                <p className="text-[11px] text-slate-500">Edit instructor logs and add newly hired faculty members.</p>
              </div>

              {!isAddingTeacher && !editingTeacher && (
                <button
                  type="button"
                  id="btn-show-add-teacher"
                  onClick={() => setIsAddingTeacher(true)}
                  className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Onboard New Teacher</span>
                </button>
              )}
            </div>

            {/* Create/Edit Profile Segment */}
            {(isAddingTeacher || editingTeacher) && (
              <form 
                onSubmit={editingTeacher ? handleSaveEditTeacher : handleCreateTeacher}
                className="bg-slate-55 dark:bg-slate-850 p-5 rounded-2xl border border-dashed border-indigo-200 dark:border-indigo-900/60 space-y-4 animate-fadeIn"
                id="teacher-profile-form"
              >
                <div className="flex justify-between items-center" id="form-title">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                    {editingTeacher ? `EDITING PROFILE: ${editingTeacher.teacher_id}` : 'ONBOARD NEW REGISTERED TEACHER'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingTeacher(false);
                      setEditingTeacher(null);
                      setNewTeacherName('');
                      setNewTeacherDept('');
                    }}
                    className="text-slate-400 hover:text-slate-600 text-xs font-sans font-bold"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Name field */}
                  <div className="space-y-1.5">
                    <label htmlFor="input-teacher-name" className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block">
                      Teacher Name
                    </label>
                    <input
                      id="input-teacher-name"
                      type="text"
                      required
                      placeholder="e.g. Professor Sarah Connors"
                      value={newTeacherName}
                      onChange={(e) => setNewTeacherName(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Department field */}
                  <div className="space-y-1.5">
                    <label htmlFor="input-teacher-dept" className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block">
                      Department or Subject taught
                    </label>
                    <input
                      id="input-teacher-dept"
                      type="text"
                      required
                      placeholder="e.g. Physics Department"
                      value={newTeacherDept}
                      onChange={(e) => setNewTeacherDept(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-750 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2" id="profile-form-submit-row">
                  <button
                    type="submit"
                    id="btn-save-profile"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 rounded-lg transition shadow-sm cursor-pointer"
                  >
                    {editingTeacher ? 'Save Changes' : 'Register Profile & Generate ID'}
                  </button>
                </div>
              </form>
            )}

            {/* Roster display table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="teachers-grid">
              {teachers.map((t) => (
                <div
                  key={t.teacher_id}
                  className="bg-slate-50/40 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between hover:shadow-sm hover:border-slate-250 transition"
                  id={`card-teacher-${t.teacher_id}`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded">
                        {t.teacher_id}
                      </span>
                      <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 uppercase sm:truncate max-w-[200px]">
                        {t.teacher_name}
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {t.department}
                    </p>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0" id="directory-actions">
                    <button
                      type="button"
                      onClick={() => startEdit(t)}
                      className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-500 hover:text-slate-850 rounded-md transition"
                      title="Edit Profile"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTeacher(t.teacher_id)}
                      className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-300 hover:text-rose-600 rounded-md transition"
                      title="Remove Profile"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

      </div>

      {/* Signature Zoom modal popup view */}
      {zoomSignature && (
        <div 
          onClick={() => setZoomSignature(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 cursor-zoom-out animate-fadeIn"
          id="signature-zoom-modal"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-100 p-6 rounded-2xl shadow-2xl max-w-sm w-full space-y-4"
          >
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-[10px] font-bold text-slate-400 font-mono">AUTHORIZED SCHOOL RECORD SIGNATURE</span>
              <button 
                onClick={() => setZoomSignature(null)} 
                className="text-slate-400 hover:text-slate-800 transition text-xs font-mono"
              >
                [CLOSE]
              </button>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950 p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-center min-h-[140px]">
              <img
                src={zoomSignature}
                alt="Zoomed Signature"
                className="w-full h-auto object-contain max-h-[160px]"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
