/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Teacher {
  teacher_id: string; // Master unique ID (also acts as QR/Barcode data)
  teacher_name: string;
  department: string;
}

export type ShiftType = 'Morning' | 'Afternoon';

export interface AttendanceRecord {
  attendance_id: string;
  teacher_id: string;
  teacher_name: string; // Denormalized for rapid searching and sorting
  department: string; // Denormalized to avoid joins
  shift: ShiftType;
  check_in: string; // ISO Datetime format
  check_out: string | null; // ISO Datetime format (null if not checked out)
  signature_url: string; // Base64 PNG image string of digital signature
}
