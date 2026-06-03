/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Teacher, AttendanceRecord } from './types';

// Sample digital signatures as simple Base64 placeholder lines for aesthetic seeding
const SAMPLE_SIGNATURE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='60' viewBox='0 0 200 60'><path d='M 10 30 Q 30 10 50 30 T 90 30 T 130 30 T 170 30' stroke='black' stroke-width='2' fill='none'/><path d='M 15 25 L 35 35' stroke='blue' stroke-width='1.5'/></svg>";

const DEFAULT_TEACHERS: Teacher[] = [
  { teacher_id: "T1001", teacher_name: "Marcus Thompson", department: "Science Department" },
  { teacher_id: "T1002", teacher_name: "Sarah Jenkins", department: "Mathematics Department" },
  { teacher_id: "T1003", teacher_name: "Elena Rostova", department: "Language Arts Department" },
  { teacher_id: "T1004", teacher_name: "James Butterfield", department: "History & Social Studies" },
  { teacher_id: "T1005", teacher_name: "Aria Nguyen", department: "Fine Arts & Music" },
];

const DEFAULT_ATTENDANCE: AttendanceRecord[] = [
  {
    attendance_id: "ATT_001",
    teacher_id: "T1001",
    teacher_name: "Marcus Thompson",
    department: "Science Department",
    shift: "Morning",
    check_in: "2026-06-01T07:15:30Z",
    check_out: "2026-06-01T15:30:12Z",
    signature_url: SAMPLE_SIGNATURE
  },
  {
    attendance_id: "ATT_002",
    teacher_id: "T1002",
    teacher_name: "Sarah Jenkins",
    department: "Mathematics Department",
    shift: "Morning",
    check_in: "2026-06-01T07:22:15Z",
    check_out: "2026-06-01T15:35:45Z",
    signature_url: SAMPLE_SIGNATURE
  },
  {
    attendance_id: "ATT_003",
    teacher_id: "T1003",
    teacher_name: "Elena Rostova",
    department: "Language Arts Department",
    shift: "Afternoon",
    check_in: "2026-06-01T12:05:10Z",
    check_out: "2026-06-01T18:10:22Z",
    signature_url: SAMPLE_SIGNATURE
  },
  {
    attendance_id: "ATT_004",
    teacher_id: "T1004",
    teacher_name: "James Butterfield",
    department: "History & Social Studies",
    shift: "Morning",
    check_in: "2026-06-02T07:45:00Z",
    check_out: "2026-06-02T15:40:00Z",
    signature_url: SAMPLE_SIGNATURE
  },
  {
    attendance_id: "ATT_005",
    teacher_id: "T1002",
    teacher_name: "Sarah Jenkins",
    department: "Mathematics Department",
    shift: "Morning",
    check_in: "2026-06-02T07:18:22Z",
    check_out: "2026-06-02T15:30:11Z",
    signature_url: SAMPLE_SIGNATURE
  },
  {
    attendance_id: "ATT_006",
    teacher_id: "T1005",
    teacher_name: "Aria Nguyen",
    department: "Fine Arts & Music",
    shift: "Afternoon",
    check_in: "2026-06-02T12:30:15Z",
    check_out: "2026-06-02T18:05:40Z",
    signature_url: SAMPLE_SIGNATURE
  },
  // Active (not checked out yet) record for Marcus today
  {
    attendance_id: "ATT_007",
    teacher_id: "T1001",
    teacher_name: "Marcus Thompson",
    department: "Science Department",
    shift: "Morning",
    check_in: "2026-06-03T07:20:00Z",
    check_out: null,
    signature_url: SAMPLE_SIGNATURE
  }
];

// LocalStorage Keys
const KEYS = {
  TEACHERS: 'teachers_list',
  ATTENDANCE: 'attendance_logs'
};

export function getTeachers(): Teacher[] {
  const data = localStorage.getItem(KEYS.TEACHERS);
  if (!data) {
    localStorage.setItem(KEYS.TEACHERS, JSON.stringify(DEFAULT_TEACHERS));
    return DEFAULT_TEACHERS;
  }
  try {
    return JSON.parse(data);
  } catch {
    return DEFAULT_TEACHERS;
  }
}

export function saveTeachers(teachers: Teacher[]): void {
  localStorage.setItem(KEYS.TEACHERS, JSON.stringify(teachers));
}

export function getAttendance(): AttendanceRecord[] {
  const data = localStorage.getItem(KEYS.ATTENDANCE);
  if (!data) {
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(DEFAULT_ATTENDANCE));
    return DEFAULT_ATTENDANCE;
  }
  try {
    return JSON.parse(data);
  } catch {
    return DEFAULT_ATTENDANCE;
  }
}

export function saveAttendance(records: AttendanceRecord[]): void {
  localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(records));
}
