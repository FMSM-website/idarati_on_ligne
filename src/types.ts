/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'student' | 'teacher' | 'staff' | 'admin';

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export type RequestPriority = 'low' | 'medium' | 'high';

export type RequestType =
  | 'work_certificate' // شهادة عمل
  | 'school_certificate' // شهادة مدرسية
  | 'transcript' // كشف نقاط
  | 'maintenance' // صيانة
  | 'lab_issue' // انشغال مخبر
  | 'activity'; // طلب نشاط

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  type: UserRole;
  studentId?: string; // رقم التسجيل
  specialty?: string; // التخصص
  academicYear?: string; // السنة الدراسية
  createdAt: string;
}

export interface AdminRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userType: UserRole;
  type: RequestType;
  priority: RequestPriority;
  details: string;
  status: RequestStatus;
  date: string; // Formatting localized text
  createdAt: number; // Unix timestamp for sorting
}

export interface ChartData {
  name: string;
  value: number;
  color: string;
}
