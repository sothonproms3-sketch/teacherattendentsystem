/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { UserCheck, Clock, ShieldCheck, CreditCard, Scan, ChevronDown } from 'lucide-react';
import { Teacher, AttendanceRecord, ShiftType } from '../types';
import SignaturePad from './SignaturePad';
import ScannerSimulator from './ScannerSimulator';

interface TeacherInterfaceProps {
  teachers: Teacher[];
  attendanceLogs: AttendanceRecord[];
  onLogRecord: (record: AttendanceRecord) => void;
  onUpdateRecord: (updatedRecord: AttendanceRecord) => void;
}

export default function TeacherInterface({
  teachers,
  attendanceLogs,
  onLogRecord,
  onUpdateRecord
}: TeacherInterfaceProps) {
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedShift, setSelectedShift] = useState<ShiftType>('Morning');
  const [logAction, setLogAction] = useState<'check_in' | 'check_out'>('check_in');
  const [signatureData, setSignatureData] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectedTeacher = teachers.find(t => t.teacher_id === selectedTeacherId);

  // Triggered when a teacher ID is successfully scanned or identified
  const handleTeacherIdentify = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    setIsScannerOpen(false);
    
    // Auto-detect if this teacher already checked-in today and has no check-out
    const todayStr = new Date().toISOString().split('T')[0];
    const activeLog = attendanceLogs.find(
      log => log.teacher_id === teacherId &&
             log.check_in.startsWith(todayStr) &&
             log.check_out === null
    );

    if (activeLog) {
      setLogAction('check_out');
      setSelectedShift(activeLog.shift);
      showTemporaryMessage('success', `Welcome back, ${activeLog.teacher_name}! Auto-selected Check-Out for your active ${activeLog.shift} shift.`);
    } else {
      setLogAction('check_in');
      showTemporaryMessage('success', `${teachers.find(t => t.teacher_id === teacherId)?.teacher_name || 'Teacher'} verified successfully!`);
    }
  };

  const showTemporaryMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => {
      setMessage(null);
    }, 5000);
  };

  const handleSignatureCaptured = (dataUrl: string) => {
    setSignatureData(dataUrl);
  };

  const handleSignatureCleared = () => {
    setSignatureData('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTeacherId) {
      showTemporaryMessage('error', 'Please select or scan your teacher profile first.');
      return;
    }

    if (!signatureData) {
      showTemporaryMessage('error', 'Please provide your digital signature to authorize logs.');
      return;
    }

    const currentTeacher = teachers.find(t => t.teacher_id === selectedTeacherId)!;
    const nowISO = new Date().toISOString();

    if (logAction === 'check_in') {
      // Check if they are already checked in for this specific shift today
      const todayStr = nowISO.split('T')[0];
      const alreadyCheckedIn = attendanceLogs.some(
        log => log.teacher_id === selectedTeacherId &&
               log.shift === selectedShift &&
               log.check_in.startsWith(todayStr)
      );

      if (alreadyCheckedIn) {
        showTemporaryMessage('error', `You have already recorded a Check-In for the ${selectedShift} shift today.`);
        return;
      }

      // Create a fresh attendance record
      const newRecord: AttendanceRecord = {
        attendance_id: `ATT_${Date.now()}`,
        teacher_id: currentTeacher.teacher_id,
        teacher_name: currentTeacher.teacher_name,
        department: currentTeacher.department,
        shift: selectedShift,
        check_in: nowISO,
        check_out: null,
        signature_url: signatureData
      };

      onLogRecord(newRecord);
      showTemporaryMessage('success', `Check-In successfully recorded for ${currentTeacher.teacher_name} at ${new Date(nowISO).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}!`);
    } else {
      // It is a check out
      // 1. First, search if there is an active check-in record for today
      const todayStr = nowISO.split('T')[0];
      const activeCheckIn = attendanceLogs.find(
        log => log.teacher_id === selectedTeacherId &&
               log.shift === selectedShift &&
               log.check_in.startsWith(todayStr) &&
               log.check_out === null
      );

      if (activeCheckIn) {
        // Update the existing record with checkout timestamp and checkout signature
        const updatedRecord: AttendanceRecord = {
          ...activeCheckIn,
          check_out: nowISO,
          signature_url: signatureData // Store signature indicating checkout or final confirmation
        };
        onUpdateRecord(updatedRecord);
        showTemporaryMessage('success', `Check-Out successfully recorded for ${currentTeacher.teacher_name} at ${new Date(nowISO).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}!`);
      } else {
        // If they did not check in, create a record showing checkout directly
        const newRecord: AttendanceRecord = {
          attendance_id: `ATT_${Date.now()}`,
          teacher_id: currentTeacher.teacher_id,
          teacher_name: currentTeacher.teacher_name,
          department: currentTeacher.department,
          shift: selectedShift,
          check_in: nowISO, // Treat current time as check_in fallback or handle directly
          check_out: nowISO,
          signature_url: signatureData
        };
        onLogRecord(newRecord);
        showTemporaryMessage('success', `Direct Check-Out registered for ${currentTeacher.teacher_name}.`);
      }
    }

    // Reset Form Fields on successful submit
    setSelectedTeacherId('');
    setSignatureData('');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden" id="teacher-workspace">
      {/* Visual Identity banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 px-6 py-8 text-white relative overflow-hidden" id="teacher-banner">
        <div className="absolute right-0 bottom-0 opacity-15 translate-x-1/4 translate-y-1/4" id="banner-art">
          <Clock className="w-64 h-64 text-indigo-200" />
        </div>
        <div className="relative z-10 space-y-1.5">
          <div className="flex items-center space-x-2 text-indigo-300 text-xs font-mono tracking-widest uppercase">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Kiosk Terminal Live</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Teacher Registry Portal</h2>
          <p className="text-slate-300 text-xs">Verify your identity, choose your shift, and stamp school clock records.</p>
        </div>
      </div>

      <div className="p-6 md:p-8">
        
        {/* Status Alerts */}
        {message && (
          <div
            id="workspace-alert"
            className={`p-4 rounded-xl border mb-6 text-xs flex items-start space-x-2.5 animate-fadeIn ${
              message.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/60 text-rose-800 dark:text-rose-300'
            }`}
          >
            <ShieldCheck className={`h-4 w-4 shrink-0 mt-0.5 ${message.type === 'success' ? 'text-emerald-500' : 'text-rose-500'}`} />
            <div>
              <p className="font-semibold">{message.type === 'success' ? 'Success Confirmation' : 'Input Validation Error'}</p>
              <p className="mt-0.5 opacity-90">{message.text}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6" id="teacher-registry-form">
          
          {/* Step 1: Identification */}
          <div className="space-y-3" id="step-id-ident">
            <div className="flex justify-between items-center">
              <label htmlFor="teacher-select" className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider block">
                1. Select or Scan Teacher Profile
              </label>
              
              <button
                type="button"
                id="btn-trigger-scanner"
                onClick={() => setIsScannerOpen(true)}
                className="flex items-center space-x-1.5 text-xs text-indigo-600 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-300 px-3 py-1.5 rounded-lg transition font-medium"
              >
                <Scan className="h-3.5 w-3.5" />
                <span>Scan Badge ID</span>
              </button>
            </div>

            <div className="relative">
              <select
                id="teacher-select"
                value={selectedTeacherId}
                onChange={(e) => handleTeacherIdentify(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none transition"
              >
                <option value="">-- Tap here to choose your name from master list --</option>
                {teachers.map((t) => (
                  <option key={t.teacher_id} value={t.teacher_id}>
                    {t.teacher_name} [{t.teacher_id}] - {t.department}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>

            {selectedTeacher && (
              <div 
                className="bg-slate-50/50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                id="profile-badge-selected"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="bg-indigo-100 dark:bg-indigo-950 p-2 rounded-lg text-indigo-600 dark:text-indigo-400">
                    <UserCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{selectedTeacher.teacher_name}</p>
                    <p className="text-[10px] text-slate-500 font-medium">{selectedTeacher.department}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-mono text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded border border-indigo-100 dark:border-indigo-900">
                    ID: {selectedTeacher.teacher_id}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="step-configs">
            {/* Step 2: Shift Configuration */}
            <div className="space-y-2.5" id="step-id-shift">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider block">
                2. Select Shift
              </label>
              <div className="grid grid-cols-2 gap-2" id="shift-toggle-group">
                <button
                  type="button"
                  id="btn-shift-morning"
                  onClick={() => setSelectedShift('Morning')}
                  className={`py-2.5 text-xs font-semibold rounded-xl border transition flex flex-col items-center justify-center space-y-1 ${
                    selectedShift === 'Morning'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <span className="text-amber-500 text-sm">☼</span>
                  <span>Morning Shift</span>
                </button>
                <button
                  type="button"
                  id="btn-shift-afternoon"
                  onClick={() => setSelectedShift('Afternoon')}
                  className={`py-2.5 text-xs font-semibold rounded-xl border transition flex flex-col items-center justify-center space-y-1 ${
                    selectedShift === 'Afternoon'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <span className="text-orange-400 text-sm">☾</span>
                  <span>Afternoon Shift</span>
                </button>
              </div>
            </div>

            {/* Step 3: Action Selection */}
            <div className="space-y-2.5" id="step-id-action">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider block">
                3. Record Type
              </label>
              <div className="grid grid-cols-2 gap-2" id="action-toggle-group">
                <button
                  type="button"
                  id="btn-action-in"
                  onClick={() => setLogAction('check_in')}
                  className={`py-3 text-xs font-bold rounded-xl border transition ${
                    logAction === 'check_in'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold'
                  }`}
                >
                  Check-In ↳
                </button>
                <button
                  type="button"
                  id="btn-action-out"
                  onClick={() => setLogAction('check_out')}
                  className={`py-3 text-xs font-bold rounded-xl border transition ${
                    logAction === 'check_out'
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-7002 dark:text-amber-300'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold'
                  }`}
                >
                  Check-Out ↰
                </button>
              </div>
            </div>
          </div>

          {/* Step 4: Digital Signature Pads */}
          <div className="space-y-2.5 pt-2" id="step-id-signature">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wider block">
              4. Authorize Signature Check
            </label>
            <SignaturePad
              onCapture={handleSignatureCaptured}
              onClear={handleSignatureCleared}
            />
          </div>

          {/* Submission and Visual Timestamp */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4" id="registry-submission-area">
            <div className="flex items-center space-x-2 text-slate-500 font-mono text-[10px]" id="live-time-indicator">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>LOGGED VIA SECURE SYSTEM TIME</span>
            </div>

            <button
              type="submit"
              id="btn-submit-attendance"
              className={`w-full md:w-auto px-8 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition shadow-sm ${
                signatureData && selectedTeacherId
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer hover:shadow-md'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200/50'
              }`}
            >
              Confirm & Submit {logAction === 'check_in' ? 'Check-In' : 'Check-Out'}
            </button>
          </div>

        </form>

      </div>

      {/* Camera and Badge Barcode Scan Terminal Modal */}
      {isScannerOpen && (
        <ScannerSimulator
          teachers={teachers}
          onScanSuccess={handleTeacherIdentify}
          onClose={() => setIsScannerOpen(false)}
        />
      )}
    </div>
  );
}
