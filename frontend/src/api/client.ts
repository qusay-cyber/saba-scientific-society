import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface LeadershipMember {
  id: number;
  full_name: string;
  role_title: string;
  level: 'supreme' | 'department';
  level_display: string;
  department: 'all' | 'cyber' | 'ai' | 'cs' | 'it' | 'is';
  department_display: string;
  display_order: number;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  instructor: string;
  location: string;
  prerequisites: string;
  start_date: string;
  end_date: string;
  max_seats: number;
  remaining_seats: number;
  approved_count: number;
  requires_approval: boolean;
  members_only: boolean;
  status: 'open' | 'closed' | 'completed';
}

export interface Enrollment {
  id: number;
  course: number;
  course_title: string;
  student_name: string;
  student_university_id: string;
  student_department?: string;
  student_level?: number;
  student_phone?: string;
  student_email?: string;
  status: 'pending' | 'approved' | 'rejected';
  attended?: boolean;
  certificate_serial: string | null;
  certificate_pdf?: string | null;
  registered_at: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  category: string;
  is_pinned: boolean;
  author_name: string;
  created_at: string;
}

export interface UserProfile {
  id: number;
  university_id: string;
  email: string;
  full_name: string;
  phone: string;
  department: string;
  academic_level: number;
  role: string;
  is_member_approved: boolean;
  is_committee: boolean;
  telegram_chat_id: string | null;
}