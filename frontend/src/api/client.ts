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

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else if (token) prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const detailText = String(error.response?.data?.detail || '');

    if (
      status === 401 &&
      !originalRequest?._retry &&
      !originalRequest?.url?.includes('/auth/login/') &&
      !originalRequest?.url?.includes('/auth/refresh/')
    ) {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({
              resolve: (newToken: string) => {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                resolve(api(originalRequest));
              },
              reject,
            });
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh/`, { refresh: refreshToken });
          const newAccess = res.data.access;
          localStorage.setItem('access_token', newAccess);
          if (res.data.refresh) {
            localStorage.setItem('refresh_token', res.data.refresh);
          }
          api.defaults.headers.common.Authorization = `Bearer ${newAccess}`;
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          processQueue(null, newAccess);
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.dispatchEvent(new CustomEvent('saba:session-expired'));
          return Promise.reject(new Error('انتهت صلاحية جلستك، يرجى تسجيل الدخول مجدداً.'));
        } finally {
          isRefreshing = false;
        }
      } else {
        localStorage.removeItem('access_token');
        window.dispatchEvent(new CustomEvent('saba:session-expired'));
        return Promise.reject(new Error('يرجى تسجيل الدخول أولاً للمتابعة.'));
      }
    }

    if (detailText.includes('تأشيرة') || detailText.toLowerCase().includes('token')) {
      error.response.data.detail = 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً.';
    }

    return Promise.reject(error);
  }
);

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


export interface AppNotification {
  id: number;
  title: string;
  message: string;
  notif_type: string;
  link_tab: string;
  is_read: boolean;
  created_at: string;
}
