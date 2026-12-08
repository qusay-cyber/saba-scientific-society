import React, { useEffect, useState } from 'react';
import {
  BookOpen, Calendar, MapPin, Users, Award, Search, CheckCircle2,
  XCircle, Send, PlusCircle, Terminal, Cpu, Database, Lock, Brain,
  ShieldCheck, Trophy, Sparkles, Filter, Target, Eye, Compass,
  GraduationCap, Rocket, HeartHandshake, Star, Download, Phone, FileSpreadsheet
} from 'lucide-react';
import { api, UserProfile,
  AppNotification, Course, Enrollment, Announcement, LeadershipMember } from './api/client';
import { Navbar } from './components/Navbar';
import { InstitutionalIdentity } from './components/InstitutionalIdentity';
import { Lang, translations } from './i18n';

export interface Achievement {
  id: number;
  title: string;
  category: 'courses' | 'activities' | 'sports';
  category_display: string;
  year: string;
  target_audience: string;
  trainer_or_badge: string;
  description: string;
  display_order: number;
}

export function App() {
  const [lang, setLang] = useState<Lang>('ar');
  const t = translations[lang];

  const [activeTab, setActiveTab] = useState<string>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [leadership, setLeadership] = useState<LeadershipMember[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  const isAdminUser = Boolean(
    user && (user.is_committee || ['super_admin', 'admin', 'committee'].includes(user.role))
  );

  // Filters
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('all');
  const [achCategoryFilter, setAchCategoryFilter] = useState<string>('all');
  const [achYearFilter, setAchYearFilter] = useState<string>('all');
  const [selectedCourseReportFilter, setSelectedCourseReportFilter] = useState<string>('all');

  // Auth Modal State (Unified Sign In / Sign Up + OTP + Google OAuth)
  const [authOpen, setAuthOpen] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [googlePendingProfile, setGooglePendingProfile] = useState<{
    credential: string;
    email: string;
    full_name: string;
  } | null>(null);
  const [authForm, setAuthForm] = useState({
    university_id: '',
    email: '',
    full_name: '',
    phone: '',
    department: 'cyber',
    academic_level: 3,
    password: '',
  });
  const [authError, setAuthError] = useState('');

  // Official Course Registration Modal State
  const [enrollModalCourse, setEnrollModalCourse] = useState<Course | null>(null);
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);
  const [enrollFormError, setEnrollFormError] = useState('');
  const [enrollForm, setEnrollForm] = useState({
    full_name: '',
    university_id: '',
    department: 'cyber',
    academic_level: 1,
    phone: '',
    email: '',
    password: '',
  });

  // Certificate Verification State
  const [serialQuery, setSerialQuery] = useState('');
  const [verifiedCert, setVerifiedCert] = useState<any>(null);
  const [verifyError, setVerifyError] = useState('');

  // Telegram Link Token
  const [tgToken, setTgToken] = useState<string | null>(null);

  // Admin Create Course Form
  const [newCourse, setNewCourse] = useState({
    title: '',
    description: '',
    instructor: '',
    location: 'القاعة الكبرى - كلية تكنولوجيا المعلومات',
    start_date: '2026-12-01T09:00',
    end_date: '2026-12-05T13:00',
    max_seats: 50,
    requires_approval: true,
    members_only: false,
  });

  // Admin Create Achievement Form
  const [newAchievement, setNewAchievement] = useState({
    title: '',
    category: 'courses',
    year: '2026',
    target_audience: 'جميع أقسام الكلية',
    trainer_or_badge: '',
    description: '',
    display_order: 1,
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    fetchPublicData();
    if (localStorage.getItem('access_token')) {
      fetchProfileAndEnrollments();
    }
  }, []);

  const toggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));

  const fetchPublicData = async () => {
    try {
      const [coursesRes, annRes, leadRes, achRes] = await Promise.all([
        api.get('/courses/'),
        api.get('/announcements/'),
        api.get('/leadership/').catch(() => ({ data: [] })),
        api.get('/achievements/').catch(() => ({ data: [] })),
      ]);
      setCourses(coursesRes.data);
      setAnnouncements(annRes.data);
      setLeadership(leadRes.data);
      setAchievements(achRes.data);
    } catch (err) {
      console.error('Error loading public data', err);
    }
  };

  const fetchProfileAndEnrollments = async () => {
    try {
      const [meRes, enrRes] = await Promise.all([
        api.get('/auth/me/'),
        api.get('/enrollments/'),
      ]);
      setUser(meRes.data);
      setEnrollments(enrRes.data);
    } catch {
      localStorage.removeItem('access_token');
      setUser(null);
    }
  };

  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications/');
      setNotifications(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {
      // ignore
    }
  };

  const handleMarkNotifRead = async (id: number, linkTab?: string) => {
    try {
      await api.post(`/notifications/${id}/mark_read/`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
    if (linkTab) setActiveTab(linkTab);
  };

  const handleMarkAllNotifsRead = async () => {
    try {
      await api.post('/notifications/mark_all_read/');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {
      // ignore
    }
  };

  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const fetchAdminUsers = async () => {
    try {
      const res = await api.get('/users/');
      setAdminUsers(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onSessionExpired = () => {
      setUser(null);
      fetchNotifications();
      setMyEnrollments([]);
      setEnrollModalCourse(null);
      setAuthError('انتهت صلاحية جلستك، يرجى تسجيل الدخول مجدداً للمتابعة.');
      setAuthOpen(true);
    };
    window.addEventListener('saba:session-expired', onSessionExpired);
    return () => window.removeEventListener('saba:session-expired', onSessionExpired);
  }, []);

  const resetAuthModalState = (registerMode = false) => {
    setIsRegisterMode(registerMode);
    setOtpStep(false);
    setOtpCode('');
    setAuthError('');
    setAuthSuccessMsg('');
    setGooglePendingProfile(null);
  };

  useEffect(() => {
    if (!authOpen || googlePendingProfile || otpStep) return;
    const clientId = '630078474338-iet4tdfissj27ma7fgrrdte90vs84hnu.apps.googleusercontent.com';
    const timer = window.setTimeout(() => {
      const g = (window as any).google;
      const btnContainer = document.getElementById('google-signin-btn');
      if (g?.accounts?.id && btnContainer) {
        g.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: any) => {
            if (!response?.credential) return;
            setAuthError('');
            setAuthLoading(true);
            try {
              const res = await api.post('/auth/google/', { credential: response.credential });
              if (res.data.status === 'authenticated') {
                localStorage.setItem('access_token', res.data.access);
                localStorage.setItem('refresh_token', res.data.refresh);
                await fetchProfileAndEnrollments();
                setAuthOpen(false);
              } else if (res.data.status === 'needs_profile') {
                setGooglePendingProfile({
                  credential: response.credential,
                  email: res.data.email,
                  full_name: res.data.full_name,
                });
                setAuthForm((prev) => ({
                  ...prev,
                  email: res.data.email,
                  full_name: res.data.full_name,
                }));
              }
            } catch (err: any) {
              setAuthError(err.response?.data?.detail || 'تعذر تسجيل الدخول عبر Google.');
            } finally {
              setAuthLoading(false);
            }
          },
        });
        btnContainer.innerHTML = '';
        g.accounts.id.renderButton(btnContainer, {
          theme: 'outline',
          size: 'large',
          width: 340,
          text: 'continue_with',
          locale: lang === 'ar' ? 'ar' : 'en',
        });
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [authOpen, isRegisterMode, otpStep, googlePendingProfile, lang]);

  const handleGoogleProfileComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googlePendingProfile) return;
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await api.post('/auth/google/', {
        credential: googlePendingProfile.credential,
        university_id: authForm.university_id,
        department: authForm.department,
        academic_level: authForm.academic_level,
        phone: authForm.phone,
      });
      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('refresh_token', res.data.refresh);
      await fetchProfileAndEnrollments();
      setGooglePendingProfile(null);
      setAuthOpen(false);
    } catch (err: any) {
      setAuthError(err.response?.data?.detail || 'تعذر إكمال بيانات الحساب.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    setAuthLoading(true);
    try {
      if (isRegisterMode) {
        if (!otpStep) {
          const res = await api.post('/auth/send-otp/', authForm);
          setOtpStep(true);
          setAuthSuccessMsg(res.data.detail || 'تم إرسال رمز التحقق إلى بريدك.');
        } else {
          const verifyRes = await api.post('/auth/verify-register/', {
            ...authForm,
            otp_code: otpCode,
          });
          localStorage.setItem('access_token', verifyRes.data.access);
          localStorage.setItem('refresh_token', verifyRes.data.refresh);
          await fetchProfileAndEnrollments();
          resetAuthModalState(false);
          setAuthOpen(false);
        }
      } else {
        const loginRes = await api.post('/auth/login/', {
          university_id: authForm.university_id,
          password: authForm.password,
        });
        localStorage.setItem('access_token', loginRes.data.access);
        localStorage.setItem('refresh_token', loginRes.data.refresh);
        await fetchProfileAndEnrollments();
        setAuthOpen(false);
      }
    } catch (err: any) {
      setAuthError(
        err.response?.data?.detail ||
          (lang === 'ar'
            ? 'تأكد من صحة البيانات المدخلة وحاول مرة أخرى'
            : 'Please verify your details and try again')
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
    setEnrollments([]);
    setActiveTab('home');
  };

  const openCourseEnrollmentModal = (course: Course) => {
    setEnrollFormError('');
    setEnrollForm({
      full_name: user?.full_name || '',
      university_id: user?.university_id || '',
      department: user?.department || 'cyber',
      academic_level: user?.academic_level || 1,
      phone: user?.phone || '',
      email: user?.email || '',
      password: '',
    });
    setEnrollModalCourse(course);
  };

  const handleOfficialCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollModalCourse) return;
    setEnrollFormError('');
    setEnrollSubmitting(true);

    try {
      if (!user) {
        try {
          await api.post('/auth/register/', {
            university_id: enrollForm.university_id.trim(),
            email: enrollForm.email.trim(),
            full_name: enrollForm.full_name.trim(),
            phone: enrollForm.phone.trim(),
            department: enrollForm.department,
            academic_level: Number(enrollForm.academic_level),
            password: enrollForm.password,
          });
        } catch {
          // في حال كان لديه حساب مسبق
        }

        const loginRes = await api.post('/auth/login/', {
          university_id: enrollForm.university_id.trim(),
          password: enrollForm.password,
        });
        localStorage.setItem('access_token', loginRes.data.access);
        localStorage.setItem('refresh_token', loginRes.data.refresh);
      }

      await api.post(`/courses/${enrollModalCourse.id}/enroll/`, {
        full_name: enrollForm.full_name.trim(),
        phone: enrollForm.phone.trim(),
        department: enrollForm.department,
        academic_level: Number(enrollForm.academic_level),
      });

      setEnrollModalCourse(null);
      await fetchPublicData();
      await fetchProfileAndEnrollments();
      alert(
        '✅ تم استلام استمارة تسجيلك بنجاح!\nطلبك الآن (قيد المراجعة) لدى إدارة الجمعية العلمية، وسيتم إشعارك فور الاعتماد وإضافتك لمجموعة الدورة.'
      );
    } catch (err: any) {
      const detail =
        err.response?.data?.detail ||
        (err.response?.data && typeof err.response.data === 'object'
          ? Object.values(err.response.data).flat().join(' - ')
          : 'تأكد من صحة البيانات المدخلة أو الرقم الجامعي وكلمة المرور.');
      setEnrollFormError(String(detail));
    } finally {
      setEnrollSubmitting(false);
    }
  };

  const handleReviewEnrollment = async (enrollmentId: number, statusDecision: 'approved' | 'rejected') => {
    try {
      await api.post(`/enrollments/${enrollmentId}/review/`, { status: statusDecision });
      fetchProfileAndEnrollments();
      fetchPublicData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'خطأ في تحديث الطلب');
    }
  };

  const handleMarkCompleted = async (enrollmentId: number) => {
    try {
      await api.post(`/enrollments/${enrollmentId}/mark_completed/`);
      fetchProfileAndEnrollments();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'تعذر اعتماد إتمام الدورة');
    }
  };

  const handleIssueCertificate = async (enrollmentId: number) => {
    try {
      const res = await api.post(`/enrollments/${enrollmentId}/issue_certificate/`);
      alert(`✅ تم إصدار الشهادة وإرسالها PDF إلى بريد الطالب!\nالرقم التسلسلي: ${res.data.serial_number}`);
      fetchProfileAndEnrollments();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'تعذر إصدار الشهادة');
    }
  };

  const handleExportCSV = () => {
    const rows = filteredAdminEnrollments;
    if (rows.length === 0) {
      alert('لا توجد بيانات متاحة للتصدير حالياً.');
      return;
    }
    const headers = ['م', 'الاسم الرباعي', 'الرقم الجامعي', 'التخصص / القسم', 'المستوى', 'رقم الواتساب', 'البريد الإلكتروني', 'الدورة', 'الحالة'];
    const csvLines = [
      headers.join(','),
      ...rows.map((r, idx) =>
        [
          idx + 1,
          `"${(r.student_name || '').replace(/"/g, '""')}"`,
          `"${r.student_university_id || ''}"`,
          `"${r.student_department || ''}"`,
          `"المستوى ${r.student_level || ''}"`,
          `"${r.student_phone || ''}"`,
          `"${r.student_email || ''}"`,
          `"${(r.course_title || '').replace(/"/g, '""')}"`,
          `"${r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob(['﻿' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `كشف_طلاب_الدورة_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyWhatsAppNumbers = () => {
    const phones = filteredAdminEnrollments
      .map((r) => (r.student_phone || '').trim())
      .filter(Boolean);
    if (phones.length === 0) {
      alert('لا توجد أرقام واتساب مسجلة في القائمة الحالية.');
      return;
    }
    navigator.clipboard.writeText(phones.join('\n'));
    alert(`✅ تم نسخ (${phones.length}) رقم واتساب إلى الحافظة بنجاح!`);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/courses/', { ...newCourse, requires_approval: true });
      alert('تم نشر الدورة بنجاح مع تفعيل المراجعة الإلزامية للطلبات!');
      setNewCourse({ ...newCourse, title: '', description: '', instructor: '' });
      fetchPublicData();
    } catch {
      alert('تأكد من صلاحيات الإدارة واكتمال الحقول');
    }
  };

  const buildStyledExcelBlob = (courseInfo: any, rows: any[]) => {
    const trs = rows
      .map(
        (r: any, idx: number) => `
        <tr style="background-color:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;">${r.index ?? idx + 1}</td>
          <td style="border:1px solid #94a3b8;text-align:right;font-weight:bold;padding:6px;">${r.full_name}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;mso-number-format:'\\@';">${r.university_id}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;">${r.department}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;">${r.academic_level}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;mso-number-format:'\\@';">${r.phone || ''}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;">${r.email || ''}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;">${r.status}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;">${r.attended}</td>
          <td style="border:1px solid #94a3b8;text-align:center;padding:6px;mso-number-format:'\\@';">${r.certificate_serial || '?'}</td>
        </tr>`
      )
      .join('');

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:x="urn:schemas-microsoft-com:office:excel"
            xmlns="http://www.w3.org/TR/REC-html40" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>??? ??????</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayRightToLeft/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
        <style>
          body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; direction: rtl; }
          table { border-collapse: collapse; width: 100%; }
        </style>
      </head>
      <body>
        <table>
          <tr>
            <td colspan="10" style="background-color:#0f172a;color:#fbbf24;font-size:12pt;font-weight:bold;text-align:center;padding:8px;border:1px solid #0f172a;">
              ????????? ??????? ? ????? ??????? ?????? ?????? ??????
            </td>
          </tr>
          <tr>
            <td colspan="10" style="background-color:#0f172a;color:#ffffff;font-size:15pt;font-weight:bold;text-align:center;padding:10px;border:1px solid #0f172a;">
              ????? ????? ??? ? ???? ????????? ????????? ????? ???????
            </td>
          </tr>
          <tr>
            <td colspan="10" style="background-color:#1e3a8a;color:#bfdbfe;font-size:12pt;font-weight:bold;text-align:center;padding:8px;border:1px solid #1e3a8a;">
              ??????? ??????? ? ???? ??????? ???????? ??????????
            </td>
          </tr>
          <tr>
            <td colspan="10" style="background-color:#eff6ff;color:#1e3a8a;font-size:11pt;font-weight:bold;text-align:center;padding:8px;border:1px solid #94a3b8;">
              ??? ???????? ??????? ??????: ${courseInfo.title} | ??????: ${courseInfo.instructor} | ??????: ${courseInfo.location}
            </td>
          </tr>
          <tr><td colspan="10" style="height:8px;"></td></tr>
          <tr>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:45px;">?</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:220px;">????? ???????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:110px;">????? ???????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:140px;">?????? / ?????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:90px;">???????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:120px;">??? ????????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:180px;">?????? ??????????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:100px;">???? ??????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:115px;">?????? / ???????</th>
            <th style="background-color:#1e3a8a;color:#ffffff;border:1px solid #0f172a;padding:8px;width:165px;">????? ???????? ???????</th>
          </tr>
          ${trs}
          <tr><td colspan="10" style="height:12px;"></td></tr>
          <tr>
            <td colspan="5" style="font-weight:bold;text-align:right;padding:8px;">????? ???? ??????: ........................................</td>
            <td colspan="5" style="font-weight:bold;text-align:left;color:#1e3a8a;padding:8px;">?????? ??????? ?????? ????????: ?. ??? ???????</td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  };

  const handleExportCourseExcel = async (courseId: number, courseTitle: string) => {
    try {
      const res = await api.get(`/courses/${courseId}/export_roster/`);
      const course = res.data?.course || { title: courseTitle, instructor: '?', location: '?' };
      const rows = res.data?.rows || [];
      if (rows.length === 0) {
        alert('?? ???? ???? ?????? ?? ??? ?????? ??? ????.');
        return;
      }
      const blob = buildStyledExcelBlob(course, rows);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `???_${courseTitle.replace(/\s+/g, '_')}.xls`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(`???? ????? ??? Excel: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handlePrintStudentPortfolio = async () => {
    try {
      const res = await api.get('/enrollments/my_portfolio/');
      const st = res.data?.student || user;
      const stats = res.data?.stats || { total_enrollments: 0, completed_courses: 0, issued_certificates: 0 };
      const records = res.data?.records || [];

      const win = window.open('', '_blank', 'width=1000,height=800');
      if (!win) {
        alert('???? ?????? ???????? ???????? ???? ????? ?????????.');
        return;
      }
      const origin = window.location.origin;
      const rowsHtml = records.length === 0
        ? '<tr><td colspan="6" style="padding:16px;color:#64748b;">?? ???? ????? ????? ?? ????? ??? ????.</td></tr>'
        : records.map((r: any, idx: number) => `
          <tr>
            <td>${idx + 1}</td>
            <td style="text-align:right;font-weight:bold;padding-right:10px;">${r.course_title}</td>
            <td>${r.instructor}</td>
            <td>${r.start_date}</td>
            <td>${r.attended ? '????? ??????' : r.status_display}</td>
            <td style="font-family:monospace;font-weight:bold;color:#1e3a8a;">${r.certificate_serial || '?'}</td>
          </tr>
        `).join('');

      win.document.write(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8" />
          <title>????? ????????? ???????? - ${st?.full_name || ''}</title>
          <style>
            @page { size: A4 portrait; margin: 14mm; }
            body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; background: #fff; padding: 12px; }
            .banner {
              display: flex; align-items: center; justify-content: space-between;
              background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
              color: #fff; padding: 16px 20px; border-radius: 14px;
              border-bottom: 4px solid #f59e0b; margin-bottom: 16px;
            }
            .logo { background: #fff; padding: 6px; border-radius: 10px; width: 68px; height: 68px; display: flex; align-items: center; justify-content: center; }
            .logo img { width: 60px; height: 60px; object-fit: contain; }
            .center { text-align: center; flex: 1; padding: 0 12px; }
            .center .top { font-size: 11px; color: #fbbf24; font-weight: bold; }
            .center h1 { margin: 4px 0; font-size: 17px; }
            .center h2 { margin: 0; font-size: 13px; color: #bfdbfe; }
            .title-bar { text-align: center; background: #eff6ff; border: 1px solid #bfdbfe; color: #1e3a8a; font-weight: 800; font-size: 15px; padding: 8px; border-radius: 10px; margin-bottom: 14px; }
            .student-card { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px; margin-bottom: 14px; font-size: 13px; }
            .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; text-align: center; }
            .stat-box { background: #0f172a; color: #fff; border-radius: 10px; padding: 10px; }
            .stat-box .num { font-size: 20px; font-weight: 800; color: #fbbf24; }
            .stat-box .lbl { font-size: 11.5px; color: #cbd5e1; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #94a3b8; padding: 8px 6px; text-align: center; }
            th { background: #1e3a8a; color: #fff; }
            tr:nth-child(even) { background: #f8fafc; }
            .footer { margin-top: 28px; padding-top: 14px; border-top: 2px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 13px; font-weight: bold; }
            .print-btn { display: block; margin: 0 auto 14px; padding: 9px 22px; background: #1e3a8a; color: #fff; border: none; border-radius: 10px; cursor: pointer; font-weight: bold; }
            @media print { .print-btn { display: none; } body { padding: 0; } }
          </style>
        </head>
        <body>
          <button class="print-btn" onclick="window.print()">????? ????? ????????? / ??? PDF</button>
          <div class="banner">
            <div class="logo"><img src="${origin}/images/university_logo.jpg" alt="????? ????? ???" /></div>
            <div class="center">
              <div class="top">????????? ??????? ? ????? ??????? ?????? ?????? ??????</div>
              <h1>????? ????? ??? ? ???? ????????? ????????? ????? ???????</h1>
              <h2>??????? ??????? ? ????? ????????? ???????? ???????</h2>
            </div>
            <div class="logo"><img src="${origin}/images/society_logo.png" alt="??????? ???????" /></div>
          </div>

          <div class="title-bar">????? ???? ??????? ?????? ?? ??????? ????????? ???????? ???????</div>

          <div class="student-card">
            <div><strong>??? ??????:</strong> ${st?.full_name || ''}</div>
            <div><strong>????? ???????:</strong> ${st?.university_id || ''}</div>
            <div><strong>?????? / ?????:</strong> ${st?.department || ''}</div>
            <div><strong>??????? ???????:</strong> ??????? ${st?.academic_level || ''}</div>
          </div>

          <div class="stats">
            <div class="stat-box"><div class="num">${stats.total_enrollments}</div><div class="lbl">?????? ??????? ???????</div></div>
            <div class="stat-box"><div class="num">${stats.completed_courses}</div><div class="lbl">??????? ???????? ?????</div></div>
            <div class="stat-box"><div class="num">${stats.issued_certificates}</div><div class="lbl">???????? ???????? ???????</div></div>
          </div>

          <table>
            <thead>
              <tr>
                <th>?</th>
                <th>????? ?????? / ???????? ????????</th>
                <th>?????? / ???????</th>
                <th>????? ????????</th>
                <th>??????</th>
                <th>????? ???????? ???????</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>

          <div class="footer">
            <div>????? ???????: ${new Date().toISOString().slice(0, 10)}</div>
            <div>?????? ??????? ?????? ????????: ?. ??? ???????</div>
          </div>
          <script>window.onload = function() { setTimeout(function(){ window.print(); }, 400); };</script>
        </body>
        </html>
      `);
      win.document.close();
    } catch (err: any) {
      alert(`???? ????? ????? ?????????: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleExportCoursePDF = async (courseId: number) => {
    try {
      const res = await api.get(`/courses/${courseId}/export_roster/`);
      const course = res.data?.course;
      const rows = res.data?.rows || [];
      if (rows.length === 0) {
        alert('لا يوجد طلاب مسجلون في هذه الدورة حتى الآن.');
        return;
      }
      const win = window.open('', '_blank', 'width=1050,height=800');
      if (!win) {
        alert('يرجى السماح بالنوافذ المنبثقة لعرض كشف الطباعة.');
        return;
      }
      const origin = window.location.origin;
      const tableRows = rows
        .map(
          (r: any) => `
          <tr>
            <td>${r.index}</td>
            <td style="text-align:right;font-weight:bold;padding-right:10px;">${r.full_name}</td>
            <td style="font-family:monospace;font-size:13px;">${r.university_id}</td>
            <td>${r.department} - م${r.academic_level}</td>
            <td>${r.status}</td>
            <td>${r.attended}</td>
            <td style="font-family:monospace;">${r.certificate_serial}</td>
            <td style="width:95px;"></td>
          </tr>`
        )
        .join('');

      win.document.write(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
          <meta charset="UTF-8" />
          <title>كشف الحضور والتقييم الرسمي - ${course.title}</title>
          <style>
            @page { size: A4 landscape; margin: 12mm; }
            body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; padding: 18px; color: #0f172a; background: #fff; }
            .official-banner {
              display: flex;
              align-items: center;
              justify-content: space-between;
              background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
              color: #ffffff;
              padding: 16px 24px;
              border-radius: 14px;
              border-bottom: 4px solid #f59e0b;
              margin-bottom: 14px;
            }
            .logo-box {
              background: #ffffff;
              padding: 6px;
              border-radius: 12px;
              width: 74px;
              height: 74px;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 10px rgba(0,0,0,0.25);
            }
            .logo-box img { width: 66px; height: 66px; object-fit: contain; }
            .banner-center { text-align: center; flex: 1; padding: 0 16px; }
            .banner-center .republic { font-size: 12px; color: #fbbf24; font-weight: bold; margin-bottom: 4px; }
            .banner-center h1 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.3px; }
            .banner-center h2 { margin: 4px 0 0; font-size: 14px; color: #bfdbfe; font-weight: 700; }
            .doc-title-bar {
              text-align: center;
              background: #eff6ff;
              border: 1px solid #bfdbfe;
              color: #1e3a8a;
              font-weight: 800;
              font-size: 15px;
              padding: 8px;
              border-radius: 10px;
              margin-bottom: 12px;
            }
            .meta {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 8px 14px;
              background: #f8fafc;
              border: 1px solid #cbd5e1;
              border-radius: 10px;
              padding: 12px 16px;
              margin-bottom: 14px;
              font-size: 13px;
            }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #94a3b8; padding: 8px 6px; text-align: center; }
            th { background: #0f172a; color: #ffffff; font-weight: bold; font-size: 12.5px; }
            tr:nth-child(even) { background: #f8fafc; }
            .footer {
              margin-top: 26px;
              padding-top: 14px;
              border-top: 2px dashed #cbd5e1;
              display: flex;
              justify-content: space-between;
              font-size: 13.5px;
              font-weight: bold;
              color: #0f172a;
            }
            .print-btn {
              display: block;
              margin: 0 auto 14px;
              padding: 9px 22px;
              background: #1e3a8a;
              color: #fff;
              border: none;
              border-radius: 10px;
              cursor: pointer;
              font-weight: bold;
              font-size: 13px;
            }
            @media print { .print-btn { display: none; } body { padding: 0; } }
          </style>
        </head>
        <body>
          <button class="print-btn" onclick="window.print()">طباعة الكشف / حفظ كملف PDF رسمي</button>
          <div class="official-banner">
            <div class="logo-box">
              <img src="${origin}/images/university_logo.jpg" alt="شعار جامعة إقليم سبأ" />
            </div>
            <div class="banner-center">
              <div class="republic">الجمهورية اليمنية — وزارة التعليم العالي والبحث العلمي</div>
              <h1>جامعة إقليم سبأ — كلية تكنولوجيا المعلومات وعلوم الحاسوب</h1>
              <h2>الجمعية العلمية — وحدة التدريب والأنشطة الأكاديمية</h2>
            </div>
            <div class="logo-box">
              <img src="${origin}/images/society_logo.png" alt="شعار الجمعية العلمية" />
            </div>
          </div>

          <div class="doc-title-bar">كشف الحضور والاجتياز الرسمي للدورة التدريبية</div>

          <div class="meta">
            <div><strong>عنوان الدورة:</strong> ${course.title}</div>
            <div><strong>المدرب / المحاضر:</strong> ${course.instructor}</div>
            <div><strong>مكان الانعقاد:</strong> ${course.location}</div>
            <div><strong>تاريخ البداية:</strong> ${course.start_date}</div>
            <div><strong>تاريخ النهاية:</strong> ${course.end_date}</div>
            <div><strong>إجمالي المسجلين:</strong> ${rows.length} طالب / طالبة</div>
          </div>
          <table>
            <thead>
              <tr>
                <th>م</th>
                <th>اسم الطالب الرباعي</th>
                <th>الرقم الجامعي</th>
                <th>التخصص والمستوى</th>
                <th>حالة القبول</th>
                <th>الحضور / الاجتياز</th>
                <th>رقم الشهادة</th>
                <th>التوقيع</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
          <div class="footer">
            <div>توقيع مدرب الدورة: ....................................</div>
            <div>اعتماد المسؤول العلمي بالجمعية: م. قصي العصيمي</div>
          </div>
          <script>window.onload = function() { setTimeout(function(){ window.print(); }, 400); };</script>
        </body>
        </html>
      `);
      win.document.close();
    } catch (err: any) {
      alert(`تعذر تجهيز كشف PDF: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleDeleteCourse = async (courseId: number, title: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف الدورة "${title}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`)) return;
    try {
      await api.delete(`/courses/${courseId}/`);
      alert('✅ تم حذف الدورة بنجاح.');
      fetchPublicData();
    } catch (err: any) {
      alert(`تعذر حذف الدورة: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleToggleCourseStatus = async (course: Course) => {
    const nextStatus = course.status === 'open' ? 'closed' : 'open';
    try {
      await api.patch(`/courses/${course.id}/`, { status: nextStatus });
      fetchPublicData();
    } catch (err: any) {
      alert(`تعذر تغيير حالة الدورة: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleSaveEditedCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    try {
      await api.patch(`/courses/${editingCourse.id}/`, {
        title: editingCourse.title,
        instructor: editingCourse.instructor,
        location: editingCourse.location,
        max_seats: editingCourse.max_seats,
        description: editingCourse.description,
        status: editingCourse.status,
      });
      alert('✅ تم تحديث بيانات الدورة بنجاح.');
      setEditingCourse(null);
      fetchPublicData();
    } catch (err: any) {
      alert(`تعذر تعديل الدورة: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleDeleteAchievement = async (achId: number, title: string) => {
    if (!window.confirm(`هل تريد حذف الإنجاز "${title}" نهائياً؟`)) return;
    try {
      await api.delete(`/achievements/${achId}/`);
      alert('✅ تم حذف الإنجاز.');
      fetchPublicData();
    } catch (err: any) {
      alert(`تعذر حذف الإنجاز: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleUpdateUserRole = async (targetUser: UserProfile,
  AppNotification, newRole: string) => {
    try {
      await api.patch(`/users/${targetUser.id}/`, {
        role: newRole,
        is_member_approved: newRole !== 'student' ? true : targetUser.is_member_approved,
      });
      alert(`✅ تم تحديث صلاحية ${targetUser.full_name} بنجاح.`);
      fetchAdminUsers();
    } catch (err: any) {
      alert(`تعذر تحديث الصلاحية: ${err?.response?.data?.detail || err?.message}`);
    }
  };

  const handleCreateAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/achievements/', newAchievement);
      alert('تم توثيق الإنجاز بنجاح في سجل الجمعية!');
      setNewAchievement({
        title: '',
        category: 'courses',
        year: '2026',
        target_audience: 'جميع أقسام الكلية',
        trainer_or_badge: '',
        description: '',
        display_order: 1,
      });
      fetchPublicData();
    } catch {
      alert('تعذر إضافة الإنجاز، تأكد من تسجيل الدخول بحساب الإدارة');
    }
  };

  const handleGenerateTelegramToken = async () => {
    try {
      const res = await api.post('/auth/me/telegram_token/');
      const token = res.data.link_token;
      setTgToken(token);
      window.location.href = `https://t.me/SabaScientificSocietyBot?start=${token}`;
    } catch {
      alert('تعذر توليد رمز الربط');
    }
  };

  const handleVerifyCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError('');
    setVerifiedCert(null);
    if (!serialQuery.trim()) return;
    try {
      const res = await api.get(`/certificates/verify/${serialQuery.trim()}/`);
      setVerifiedCert(res.data);
    } catch {
      setVerifyError(
        lang === 'ar'
          ? 'لم يتم العثور على شهادة مطابقة لهذا الرقم التسلسلي.'
          : 'No certificate found matching this serial number.'
      );
    }
  };

  const supremeMembers = leadership.filter((m) => m.level === 'supreme');
  const deptMembers = leadership.filter(
    (m) => m.level === 'department' && (selectedDeptFilter === 'all' || m.department === selectedDeptFilter)
  );

  const filteredAchievements = achievements.filter((item) => {
    const matchCat = achCategoryFilter === 'all' || item.category === achCategoryFilter;
    const matchYear = achYearFilter === 'all' || item.year === achYearFilter;
    return matchCat && matchYear;
  });

  const filteredAdminEnrollments = enrollments.filter(
    (enr) => selectedCourseReportFilter === 'all' || String(enr.course) === selectedCourseReportFilter
  );

  const courseAchievementsCount = achievements.filter((a) => a.category === 'courses').length;
  const activityAchievementsCount = achievements.filter((a) => a.category === 'activities').length;
  const sportAchievementsCount = achievements.filter((a) => a.category === 'sports').length;

  const strategicGoals = [
    {
      icon: Rocket,
      title: 'ردم الفجوة مع سوق العمل',
      desc: 'تنظيم دورات ومسارات تطبيقية مكثفة في البرمجة، الأمن السيبراني، الشبكات، وتطوير الويب لتأهيل الطالب عملياً.',
      color: 'text-blue-600 bg-blue-50',
    },
    {
      icon: GraduationCap,
      title: 'دعم التفوق والتحصيل الأكاديمي',
      desc: 'عقد سلسلات تقوية مجانية في المقررات العلمية والتخصصية قبيل الاختبارات بإشراف نخبة من أوائل الكلية.',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      icon: HeartHandshake,
      title: 'رعاية وإرشاد الطلاب المستجدين',
      desc: 'تشكيل لجان استقبال ميدانية لتسهيل إجراءات القبول والتسجيل وتعريف الطلاب الجدد بالخطط الدراسية والحياة الجامعية.',
      color: 'text-amber-600 bg-amber-50',
    },
    {
      icon: Award,
      title: 'تكريم المتفوقين وتحفيز الإبداع',
      desc: 'إقامة المهرجانات السنوية لتكريم أوائل الأقسام والمستويات الدراسية وترسيخ ثقافة التميز والابتكار التقني.',
      color: 'text-purple-600 bg-purple-50',
    },
    {
      icon: ShieldCheck,
      title: 'نشر الوعي بالأمن الرقمي',
      desc: 'تنفيذ ندوات توعوية شاملة على مستوى الجامعة لحماية الطلاب والمجتمع من المخاطر السيبرانية والهندسة الاجتماعية.',
      color: 'text-rose-600 bg-rose-50',
    },
    {
      icon: Trophy,
      title: 'تعزيز النشاط الرياضي والاجتماعي',
      desc: 'تنظيم البطولات الرياضية والذهنية والمبادرات الإنسانية لبناء شخصية طالب متوازنة تجمع بين العلم والأخلاق.',
      color: 'text-cyan-600 bg-cyan-50',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Navbar
        lang={lang}
        toggleLang={toggleLang}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkNotifRead={handleMarkNotifRead}
        onMarkAllNotifsRead={handleMarkAllNotifsRead}
      />

      {/* ==================== HOME TAB ==================== */}
      {activeTab === 'home' && (
        <main>
          <section className="relative overflow-hidden bg-gradient-to-bl from-[#040914] via-[#0A1936] to-[#060E20] text-white pt-20 pb-28 px-4 border-b border-amber-500/20">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_45%)] pointer-events-none" />
            <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center relative z-10">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2.5 bg-amber-400/10 border border-amber-400/30 text-amber-300 px-4 py-2 rounded-full text-xs sm:text-sm font-bold shadow-sm">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{t.hero.badge}</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight text-white">
                  نُصنّع قادة التقنية <span className="text-amber-400">ونُوثّق الإنجاز</span> بالعلم والعمل
                </h1>
                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                  البوابة الرسمية للجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب؛ بيت الخبرة الطلابي الأول للتأهيل التقني، البحث العلمي، خدمة الطالب، وإصدار الشهادات الإلكترونية المعتمدة.
                </p>
                <div className="flex flex-wrap gap-3.5 pt-3">
                  <button
                    onClick={() => setActiveTab('achievements')}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-7 py-3.5 rounded-xl font-black shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
                  >
                    <Trophy className="w-5 h-5" />
                    <span>سجل الإنجازات الموثق (2024–2026)</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('courses')}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-7 py-3.5 rounded-xl font-bold shadow-lg shadow-blue-600/25 transition"
                  >
                    {t.hero.ctaPrimary}
                  </button>
                  <button
                    onClick={() => setActiveTab('leadership')}
                    className="bg-white/10 hover:bg-white/15 text-white border border-white/20 px-6 py-3.5 rounded-xl font-bold transition"
                  >
                    {t.nav.leadership}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                <div className="bg-white/[0.06] backdrop-blur-md border border-white/10 hover:border-amber-400/40 p-5 rounded-2xl transition">
                  <Lock className="w-8 h-8 text-amber-400 mb-3" />
                  <h3 className="font-extrabold text-base">{t.departments.cyber}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">أمن الشبكات، الاختراق الأخلاقي، والتحقيق الجنائي الرقمي</p>
                </div>
                <div className="bg-white/[0.06] backdrop-blur-md border border-white/10 hover:border-purple-400/40 p-5 rounded-2xl transition">
                  <Brain className="w-8 h-8 text-purple-400 mb-3" />
                  <h3 className="font-extrabold text-base">{t.departments.ai}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">تعلم الآلة، الشبكات العصبية، والرؤية الحاسوبية</p>
                </div>
                <div className="bg-white/[0.06] backdrop-blur-md border border-white/10 hover:border-blue-400/40 p-5 rounded-2xl transition">
                  <Terminal className="w-8 h-8 text-blue-400 mb-3" />
                  <h3 className="font-extrabold text-base">{t.departments.cs}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">الخوارزميات، هندسة البرمجيات، والأنظمة الذكية</p>
                </div>
                <div className="bg-white/[0.06] backdrop-blur-md border border-white/10 hover:border-emerald-400/40 p-5 rounded-2xl transition">
                  <Cpu className="w-8 h-8 text-emerald-400 mb-3" />
                  <h3 className="font-extrabold text-base">{t.departments.it}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">البنية التحتية، الحوسبة السحابية، وتطوير الويب</p>
                </div>
                <div className="col-span-2 bg-white/[0.06] backdrop-blur-md border border-white/10 hover:border-cyan-400/40 p-5 rounded-2xl flex items-center gap-4 transition">
                  <Database className="w-8 h-8 text-cyan-400 shrink-0" />
                  <div>
                    <h3 className="font-extrabold text-base">{t.departments.is}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">تحليل البيانات، قواعد البيانات المؤسسية، ونظم دعم القرار</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto px-4 -mt-12 relative z-20">
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="border-l border-slate-100 last:border-none">
                <div className="text-3xl sm:text-4xl font-black text-blue-800">{achievements.length || 21}+</div>
                <div className="text-xs sm:text-sm font-bold text-slate-600 mt-1.5">إنجازاً ومبادرة موثقة (2024–2026)</div>
              </div>
              <div className="border-l border-slate-100 last:border-none">
                <div className="text-3xl sm:text-4xl font-black text-emerald-600">{courseAchievementsCount || 12}</div>
                <div className="text-xs sm:text-sm font-bold text-slate-600 mt-1.5">دورات تخصصية ومسارات تقوية</div>
              </div>
              <div className="border-l border-slate-100 last:border-none">
                <div className="text-3xl sm:text-4xl font-black text-amber-500">5</div>
                <div className="text-xs sm:text-sm font-bold text-slate-600 mt-1.5">أقسام أكاديمية تحت مظلة الجمعية</div>
              </div>
              <div>
                <div className="text-3xl sm:text-4xl font-black text-purple-700">🏆 1st</div>
                <div className="text-xs sm:text-sm font-bold text-slate-600 mt-1.5">بطل دوري كليات الجامعة</div>
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto pt-20 pb-12 px-4">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <span className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-800 px-3.5 py-1 rounded-full text-xs font-extrabold mb-3">
                <Compass className="w-3.5 h-3.5" /> الهوية المؤسسية للجمعية
              </span>
              <h2 className="text-3xl font-black text-slate-900">رؤيتنا، رسالتنا، وقيمنا</h2>
              <p className="text-slate-600 text-sm sm:text-base mt-2">
                نعمل وفق رؤية مؤسسية واضحة تجعل من الطالب محوراً للعملية التعليمية والتطوير التقني في جامعة إقليم سبأ.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-3xl p-8 shadow-lg border border-blue-900">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/20 text-amber-400 flex items-center justify-center mb-5">
                  <Eye className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-black mb-3 text-amber-400">رؤيتنا (Our Vision)</h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  الريادة والتميز الطلابي على مستوى الجامعات اليمنية في بناء جيل تقني مبدع، متسلح بالمعرفة الحديثة، وقادر على المنافسة في سوق العمل والبحث العلمي.
                </p>
              </div>

              <div className="bg-white rounded-3xl p-8 shadow-md border border-slate-200">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-5">
                  <Target className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-black mb-3 text-slate-900">رسالتنا (Our Mission)</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  تمكين طلاب كلية تكنولوجيا المعلومات وعلوم الحاسوب أكاديمياً ومهارياً عبر تنفيذ الدورات النوعية، المسارات البرمجية، دعم المستجدين، ورعاية المواهب والأنشطة الطلابية.
                </p>
              </div>

              <div className="bg-white rounded-3xl p-8 shadow-md border border-slate-200">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
                  <Star className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-black mb-3 text-slate-900">قيمنا الجوهرية</h3>
                <ul className="text-slate-600 text-sm space-y-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> الإتقان والجودة في كل برنامج تدريبي</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> الشفافية وتكافؤ الفرص لجميع الطلاب</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> روح الفريق والعمل التطوعي المؤسسي</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="bg-slate-100/80 border-y border-slate-200/80 py-16 px-4">
            <div className="max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <h2 className="text-3xl font-black text-slate-900">أهدافنا الاستراتيجية</h2>
                <p className="text-slate-600 text-sm mt-2">ستة محاور رئيسية تقود خططنا السنوية لخدمة طلاب الكلية</p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {strategicGoals.map((goal, idx) => {
                  const IconComponent = goal.icon;
                  return (
                    <div key={idx} className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
                      <div className={`w-12 h-12 rounded-xl ${goal.color} flex items-center justify-center mb-4`}>
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <h3 className="font-extrabold text-lg text-slate-900 mb-2">{goal.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{goal.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="max-w-7xl mx-auto py-16 px-4">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-amber-500" />
                  <span>نماذج من حصاد الجمعية (2024–2026)</span>
                </h2>
                <p className="text-slate-600 text-sm mt-1">أرقام وإنجازات حقيقية على أرض الواقع تتحدث عن حجم العطاء</p>
              </div>
              <button
                onClick={() => setActiveTab('achievements')}
                className="bg-slate-900 text-white hover:bg-blue-700 px-6 py-3 rounded-xl font-bold text-sm transition shadow"
              >
                عرض السجل الكامل ({achievements.length}) ومصنفاً حسب السنوات ←
              </button>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {achievements.slice(0, 6).map((item) => (
                <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                        item.category === 'courses'
                          ? 'bg-blue-100 text-blue-800'
                          : item.category === 'sports'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {item.category_display}
                      </span>
                      <span className="text-xs font-black bg-slate-900 text-amber-400 px-2.5 py-1 rounded-lg">
                        {item.year}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 mb-2 leading-snug">{item.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{item.description}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">🎯 {item.target_audience}</span>
                    {item.trainer_or_badge && (
                      <span className="bg-slate-100 text-slate-800 px-2.5 py-1 rounded-md font-bold">
                        {item.trainer_or_badge}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <div className="max-w-7xl mx-auto px-4 pb-12">
            <InstitutionalIdentity />
          </div>
        </main>
      )}

      {/* ==================== ACHIEVEMENTS ARCHIVE TAB ==================== */}
      {activeTab === 'achievements' && (
        <section className="max-w-7xl mx-auto py-12 px-4 space-y-8">
          <div className="bg-gradient-to-l from-slate-950 via-blue-950 to-slate-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl border border-amber-500/20">
            <div className="max-w-3xl">
              <span className="inline-block bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3.5 py-1 rounded-full text-xs font-bold mb-3">
                الأرشيف الرسمي الموثق • 2024 — 2026
              </span>
              <h2 className="text-3xl sm:text-4xl font-black mb-3">حصاد وإنجازات الجمعية العلمية</h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                سجل متكامل يوثّق جهود الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب في التأهيل التقني، دعم التحصيل الأكاديمي، رعاية المستجدين، والتمثيل الرياضي المشرف للكلية.
              </p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1 ml-2">
                <Filter className="w-4 h-4" /> التصنيف:
              </span>
              {[
                { key: 'all', label: `الكل (${achievements.length})` },
                { key: 'courses', label: `الدورات العلمية والتقوية (${courseAchievementsCount})` },
                { key: 'activities', label: `الأنشطة الطلابية والمبادرات (${activityAchievementsCount})` },
                { key: 'sports', label: `البطولات الرياضية (${sportAchievementsCount})` },
              ].map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setAchCategoryFilter(cat.key)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    achCategoryFilter === cat.key
                      ? 'bg-blue-700 text-white shadow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">السنة:</span>
              {['all', '2024', '2025', '2026'].map((yr) => (
                <button
                  key={yr}
                  onClick={() => setAchYearFilter(yr)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    achYearFilter === yr
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {yr === 'all' ? 'جميع السنوات' : yr}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAchievements.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        item.category === 'courses'
                          ? 'bg-blue-100 text-blue-800'
                          : item.category === 'sports'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.category_display}
                    </span>
                    <span className="text-xs font-black bg-slate-900 text-amber-400 px-2.5 py-1 rounded-lg">
                      {item.year}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg text-slate-900 mb-2 leading-snug">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{item.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="text-slate-700 font-semibold">🎯 الفئة المستهدفة: {item.target_audience}</div>
                  {item.trainer_or_badge && (
                    <div className="inline-block bg-slate-100 text-slate-800 px-3 py-1 rounded-lg font-bold">
                      {item.trainer_or_badge}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================== LEADERSHIP TAB ==================== */}
      {activeTab === 'leadership' && (
        <section className="max-w-7xl mx-auto py-12 px-4 space-y-12">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-extrabold text-slate-900">{t.leadership.title}</h2>
            <p className="text-slate-600 mt-2">{t.leadership.subtitle}</p>
          </div>

          <div>
            <h3 className="text-xl font-bold text-blue-950 border-r-4 border-amber-500 pr-3 mb-6">
              {t.leadership.supremeTitle}
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {supremeMembers.map((member) => (
                <div
                  key={member.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex items-start gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-950 text-amber-400 flex items-center justify-center font-extrabold text-lg shrink-0">
                    {member.full_name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-base">{member.full_name}</h4>
                    <p className="text-sm text-blue-700 font-medium mt-1">{member.role_title}</p>
                    <span className="inline-block mt-2 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      {member.department_display}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
              <h3 className="text-xl font-bold text-blue-950 border-r-4 border-blue-600 pr-3">
                {t.leadership.deptTitle}
              </h3>
              <div className="flex flex-wrap gap-2">
                {(['all', 'cyber', 'ai', 'cs', 'it', 'is'] as const).map((deptKey) => (
                  <button
                    key={deptKey}
                    onClick={() => setSelectedDeptFilter(deptKey)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                      selectedDeptFilter === deptKey
                        ? 'bg-blue-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {deptKey === 'all' ? t.leadership.filterAll : t.departments[deptKey]}
                  </button>
                ))}
              </div>
            </div>

            {deptMembers.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
                سيتم إضافة قوائم أعضاء اللجان في هذا القسم قريباً.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {deptMembers.map((member) => (
                  <div
                    key={member.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start gap-4"
                  >
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-blue-900 flex items-center justify-center font-bold shrink-0">
                      {member.full_name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{member.full_name}</h4>
                      <p className="text-sm text-slate-600 mt-0.5">{member.role_title}</p>
                      <span className="inline-block mt-2 text-xs bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">
                        {member.department_display}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      
            <InstitutionalIdentity />
          
        </>)}

      {/* ==================== COURSES TAB ==================== */}
      {activeTab === 'courses' && (
        <section className="max-w-7xl mx-auto py-12 px-4">
          <div className="mb-8">
            <h2 className="text-3xl font-extrabold">{t.courses.title}</h2>
            <p className="text-sm text-slate-600 mt-1">اختر الدورة المناسبة وقم بتعبئة استمارة القيد الرسمية ليتم مراجعة طلبك واعتماده</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div key={course.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                    {course.status === 'open' ? t.courses.open : t.courses.closed}
                  </span>
                  <h3 className="text-xl font-bold mt-3 mb-2">{course.title}</h3>
                  <p className="text-sm text-slate-600 mb-4">{course.description}</p>
                  <div className="space-y-2 text-xs text-slate-500 border-t pt-4">
                    <div className="flex items-center gap-2"><Users className="w-4 h-4 text-blue-600" /> {t.courses.instructor}: {course.instructor}</div>
                    <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-blue-600" /> {t.courses.location}: {course.location}</div>
                    <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-blue-600" /> {new Date(course.start_date).toLocaleDateString()}</div>
                    <div className="flex items-center gap-2 font-semibold text-slate-700"><BookOpen className="w-4 h-4 text-emerald-600" /> {t.courses.seats}: {course.remaining_seats} / {course.max_seats}</div>
                  </div>
                </div>
                <button
                  disabled={course.status !== 'open' || course.remaining_seats <= 0}
                  onClick={() => openCourseEnrollmentModal(course)}
                  className="mt-6 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold py-2.5 rounded-xl transition shadow-sm"
                >
                  تعبئة استمارة التسجيل في الدورة
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ==================== ANNOUNCEMENTS TAB ==================== */}
      {activeTab === 'announcements' && (
        <section className="max-w-5xl mx-auto py-12 px-4 space-y-6">
          <h2 className="text-3xl font-extrabold mb-6">{t.nav.announcements}</h2>
          {announcements.map((ann) => (
            <article key={ann.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-bold bg-amber-100 text-amber-800 px-3 py-1 rounded-full">{ann.category}</span>
                <span className="text-xs text-slate-400">{new Date(ann.created_at).toLocaleDateString()}</span>
              </div>
              <h3 className="text-xl font-bold mb-2">{ann.title}</h3>
              <p className="text-slate-600 whitespace-pre-line">{ann.content}</p>
            </article>
          ))}
        </section>
      )}

      {/* ==================== VERIFY CERTIFICATE TAB ==================== */}
      {activeTab === 'verify' && (
        <section className="max-w-xl mx-auto py-16 px-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center">
            <Award className="w-12 h-12 text-blue-600 mx-auto mb-3" />
            <h2 className="text-2xl font-extrabold">{t.verify.title}</h2>
            <p className="text-sm text-slate-500 mt-1 mb-6">{t.verify.subtitle}</p>
            <form onSubmit={handleVerifyCertificate} className="flex gap-2">
              <input
                type="text"
                placeholder={t.verify.placeholder}
                value={serialQuery}
                onChange={(e) => setSerialQuery(e.target.value)}
                className="flex-1 border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-600"
              />
              <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-bold flex items-center gap-1.5">
                <Search className="w-4 h-4" /> {t.verify.btn}
              </button>
            </form>
            {verifyError && <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm font-medium">{verifyError}</div>}
            {verifiedCert && (
              <div className="mt-6 p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-right space-y-2">
                <div className="flex items-center gap-2 text-emerald-700 font-bold text-lg">
                  <CheckCircle2 className="w-6 h-6" /> شهادة إلكترونية معتمدة وصحيحة
                </div>
                <p className="text-sm"><strong>اسم الطالب:</strong> {verifiedCert.student_name}</p>
                <p className="text-sm"><strong>الرقم الجامعي:</strong> {verifiedCert.university_id}</p>
                <p className="text-sm"><strong>الدورة التدريبية:</strong> {verifiedCert.course_title}</p>
                <p className="text-sm"><strong>الرقم التسلسلي:</strong> {verifiedCert.serial_number}</p>
                <p className="text-sm"><strong>تاريخ الإصدار:</strong> {new Date(verifiedCert.issued_at).toLocaleDateString()}</p>
                {verifiedCert.pdf_file && (
                  <div className="pt-3">
                    <a
                      href={verifiedCert.pdf_file.startsWith('http') ? verifiedCert.pdf_file : `${(import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace('/api', '')}${verifiedCert.pdf_file}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-bold shadow"
                    >
                      <Download className="w-4 h-4" /> تحميل نسخة الشهادة المعتمدة (PDF)
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ==================== DASHBOARD (STUDENT & ADMIN) ==================== */}
      {activeTab === 'dashboard' && user && (
        <section className="max-w-7xl mx-auto py-12 px-4 space-y-10">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap justify-between items-center gap-4">
            <div>
              <h2 className="text-2xl font-extrabold">{user.full_name}</h2>
              <p className="text-sm text-slate-500">
                الرقم الجامعي: {user.university_id} • {isAdminUser ? 'مسؤول في الجمعية العلمية' : 'طالب'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {user.telegram_chat_id ? (
                <span className="bg-emerald-100 text-emerald-800 px-4 py-2 rounded-xl text-xs font-bold">
                  ✓ مرتبط ببوت تيليجرام
                </span>
              ) : (
                <button
                  onClick={handleGenerateTelegramToken}
                  className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> ربط حسابي ببوت تيليجرام
                </button>
              )}
            </div>
            {tgToken && (
              <div className="w-full bg-sky-50 border border-sky-200 p-4 rounded-xl text-sm text-sky-900">
                أرسل هذا الأمر إلى بوت الجمعية في تيليجرام لإكمال الربط: <code className="font-bold bg-white px-2 py-1 rounded">/start {tgToken}</code> <a href={`https://t.me/SabaScientificSocietyBot?start=${tgToken}`} target="_blank" rel="noopener noreferrer" className="inline-block mr-2 bg-sky-600 hover:bg-sky-700 text-white px-3 py-1 rounded-lg font-bold text-xs">فتح البوت في تيليجرام ↗</a>
              </div>
            )}
          </div>

          {isAdminUser && (
            
            <>
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">التحكم المطلق بالدورات المنشورة والتجريبية</h3>
                  <p className="text-xs text-slate-500 mt-0.5">تعديل بيانات أي دورة، إغلاقها، أو حذفها نهائياً بضغطة زر</p>
                </div>
                <span className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">
                  إجمالي الدورات: {courses.length}
                </span>
              </div>

              {editingCourse && (
                <form onSubmit={handleSaveEditedCourse} className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-sm text-amber-900">تعديل الدورة: {editingCourse.title}</h4>
                    <button type="button" onClick={() => setEditingCourse(null)} className="text-xs text-slate-500 hover:text-slate-800">إلغاء</button>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input required value={editingCourse.title} onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })} placeholder="عنوان الدورة" className="border rounded-xl px-3 py-2 text-xs bg-white" />
                    <input required value={editingCourse.instructor} onChange={(e) => setEditingCourse({ ...editingCourse, instructor: e.target.value })} placeholder="المدرب" className="border rounded-xl px-3 py-2 text-xs bg-white" />
                    <input required value={editingCourse.location} onChange={(e) => setEditingCourse({ ...editingCourse, location: e.target.value })} placeholder="القاعة" className="border rounded-xl px-3 py-2 text-xs bg-white" />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input type="number" min={1} value={editingCourse.max_seats} onChange={(e) => setEditingCourse({ ...editingCourse, max_seats: Number(e.target.value) })} placeholder="المقاعد" className="border rounded-xl px-3 py-2 text-xs bg-white" />
                    <select value={editingCourse.status} onChange={(e) => setEditingCourse({ ...editingCourse, status: e.target.value as any })} className="border rounded-xl px-3 py-2 text-xs bg-white">
                      <option value="open">مفتوحة للتسجيل</option>
                      <option value="closed">مغلقة</option>
                      <option value="completed">مكتملة</option>
                    </select>
                    <button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl py-2 px-4">حفظ التعديلات</button>
                  </div>
                  <textarea rows={2} value={editingCourse.description} onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })} placeholder="الوصف" className="w-full border rounded-xl px-3 py-2 text-xs bg-white" />
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b">
                      <th className="py-3 px-3">عنوان الدورة</th>
                      <th className="py-3 px-3">المدرب / القاعة</th>
                      <th className="py-3 px-3">المقاعد</th>
                      <th className="py-3 px-3">الحالة</th>
                      <th className="py-3 px-3 text-left">إجراءات التحكم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3 font-bold text-slate-900">{c.title}</td>
                        <td className="py-3 px-3 text-slate-600">{c.instructor} - {c.location}</td>
                        <td className="py-3 px-3">{c.approved_count} / {c.max_seats}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold ${c.status === 'open' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}`}>
                            {c.status === 'open' ? 'مفتوحة' : c.status === 'closed' ? 'مغلقة' : 'مكتملة'}
                          </span>
                        </td>
                        <td className="py-3 px-3 flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => handleExportCourseExcel(c.id, c.title)} className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-bold transition">Excel</button>
                          <button type="button" onClick={() => handleExportCoursePDF(c.id)} className="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white font-bold transition">كشف PDF</button>
                          <button type="button" onClick={() => setEditingCourse(c)} className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold">تعديل</button>
                          <button type="button" onClick={() => handleToggleCourseStatus(c)} className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold">
                            {c.status === 'open' ? 'إغلاق' : 'فتح'}
                          </button>
                          <button type="button" onClick={() => handleDeleteCourse(c.id, c.title)} className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white font-bold transition">
                            حذف نهائي
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {achievements.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-sm font-extrabold text-slate-800 mb-3">إدارة سجل الإنجازات والأرشيف ({achievements.length})</h4>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {achievements.map((ach: any) => (
                      <div key={ach.id} className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs">
                        <span className="font-bold text-slate-800 truncate">{ach.title}</span>
                        <button type="button" onClick={() => handleDeleteAchievement(ach.id, ach.title)} className="shrink-0 px-2 py-1 rounded-lg bg-red-100 hover:bg-red-600 text-red-700 hover:text-white font-bold transition">
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminUsers.length > 0 && (
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-sm font-extrabold text-slate-800 mb-3">إدارة صلاحيات الأعضاء والمشرفين ({adminUsers.length})</h4>
                  <div className="overflow-x-auto max-h-72">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b">
                          <th className="py-2.5 px-3">الاسم</th>
                          <th className="py-2.5 px-3">الرقم الجامعي / البريد</th>
                          <th className="py-2.5 px-3">الصلاحية الحالية</th>
                          <th className="py-2.5 px-3 text-left">تغيير الصلاحية</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminUsers.map((u) => (
                          <tr key={u.id}>
                            <td className="py-2.5 px-3 font-bold text-slate-900">{u.full_name}</td>
                            <td className="py-2.5 px-3 text-slate-500">{u.university_id} - {u.email || 'بدون بريد'}</td>
                            <td className="py-2.5 px-3 font-bold text-blue-700">{u.role}</td>
                            <td className="py-2.5 px-3 text-left">
                              <select
                                value={u.role}
                                onChange={(e) => handleUpdateUserRole(u, e.target.value)}
                                className="border rounded-lg px-2.5 py-1 text-xs bg-white font-bold"
                              >
                                <option value="student">طالب (Student)</option>
                                <option value="member">عضو جمعية (Member)</option>
                                <option value="committee">مشرف لجنة (Committee)</option>
                                <option value="admin">مدير إداري (Admin)</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg font-extrabold mb-4 flex items-center gap-2 text-blue-950">
                  <PlusCircle className="w-5 h-5 text-blue-600" /> نشر دورة تدريبية جديدة (بنظام الموافقة المسبقة)
                </h3>
                <form onSubmit={handleCreateCourse} className="space-y-4">
                  <input required placeholder="عنوان الدورة التدريبية" value={newCourse.title} onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })} className="w-full border rounded-xl px-4 py-2.5 text-sm" />
                  <div className="grid grid-cols-2 gap-3">
                    <input required placeholder="اسم المدرب" value={newCourse.instructor} onChange={(e) => setNewCourse({ ...newCourse, instructor: e.target.value })} className="border rounded-xl px-4 py-2.5 text-sm" />
                    <input required placeholder="القاعة / المكان" value={newCourse.location} onChange={(e) => setNewCourse({ ...newCourse, location: e.target.value })} className="border rounded-xl px-4 py-2.5 text-sm" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input type="datetime-local" value={newCourse.start_date} onChange={(e) => setNewCourse({ ...newCourse, start_date: e.target.value })} className="border rounded-xl px-3 py-2 text-xs" />
                    <input type="datetime-local" value={newCourse.end_date} onChange={(e) => setNewCourse({ ...newCourse, end_date: e.target.value })} className="border rounded-xl px-3 py-2 text-xs" />
                    <input type="number" placeholder="المقاعد" value={newCourse.max_seats} onChange={(e) => setNewCourse({ ...newCourse, max_seats: Number(e.target.value) })} className="border rounded-xl px-3 py-2 text-sm" />
                  </div>
                  <textarea required placeholder="وصف الدورة ومحاورها..." value={newCourse.description} onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })} className="w-full border rounded-xl px-4 py-2.5 text-sm" rows={3} />
                  <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm">
                    نشر الدورة الآن
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-amber-200 p-6 shadow-sm">
                <h3 className="text-lg font-extrabold mb-4 flex items-center gap-2 text-amber-900">
                  <Trophy className="w-5 h-5 text-amber-500" /> توثيق إنجاز / دورة جديدة في الأرشيف
                </h3>
                <form onSubmit={handleCreateAchievement} className="space-y-4">
                  <input
                    required
                    placeholder="عنوان الدورة أو الفعالية أو البطولة"
                    value={newAchievement.title}
                    onChange={(e) => setNewAchievement({ ...newAchievement, title: e.target.value })}
                    className="w-full border rounded-xl px-4 py-2.5 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={newAchievement.category}
                      onChange={(e) => setNewAchievement({ ...newAchievement, category: e.target.value })}
                      className="border rounded-xl px-3 py-2.5 text-sm bg-white"
                    >
                      <option value="courses">الدورات العلمية والتقوية</option>
                      <option value="activities">الأنشطة الطلابية والمبادرات</option>
                      <option value="sports">البطولات والأنشطة الرياضية</option>
                    </select>
                    <select
                      value={newAchievement.year}
                      onChange={(e) => setNewAchievement({ ...newAchievement, year: e.target.value })}
                      className="border rounded-xl px-3 py-2.5 text-sm bg-white"
                    >
                      <option value="2026">عام 2026</option>
                      <option value="2025">عام 2025</option>
                      <option value="2024">عام 2024</option>
                      <option value="2027">عام 2027</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="القسم / الفئة المستهدفة"
                      value={newAchievement.target_audience}
                      onChange={(e) => setNewAchievement({ ...newAchievement, target_audience: e.target.value })}
                      className="border rounded-xl px-4 py-2.5 text-sm"
                    />
                    <input
                      placeholder="المدرب أو النتيجة (مثال: المركز الأول)"
                      value={newAchievement.trainer_or_badge}
                      onChange={(e) => setNewAchievement({ ...newAchievement, trainer_or_badge: e.target.value })}
                      className="border rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    placeholder="شرح مختصر لمحاور الدورة أو تفاصيل الإنجاز..."
                    value={newAchievement.description}
                    onChange={(e) => setNewAchievement({ ...newAchievement, description: e.target.value })}
                    className="w-full border rounded-xl px-4 py-2.5 text-sm"
                    rows={3}
                  />
                  <button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 px-6 py-2.5 rounded-xl font-extrabold text-sm">
                    حفظ ونشر في سجل الإنجازات
                  </button>
                </form>
              </div>
            </div>
            </>
          )}

          {/* كشوفات الطلاب وإدارة الطلبات */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {isAdminUser ? 'كشوفات المسجلين ومراجعة الطلبات وإصدار الشهادات' : 'دوراتي المسجلة'}
                </h3>
                {isAdminUser && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    المسار الرسمي: اعتماد الطلب ← إتمام الدورة ← إصدار وإرسال الشهادة PDF إلى بريد الطالب
                  </p>
                )}
              </div>

              {isAdminUser && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={selectedCourseReportFilter}
                    onChange={(e) => setSelectedCourseReportFilter(e.target.value)}
                    className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold bg-slate-50"
                  >
                    <option value="all">جميع الدورات ({enrollments.length})</option>
                    {courses.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.title}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={handleCopyWhatsAppNumbers}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5" /> نسخ أرقام الواتساب
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="bg-slate-900 hover:bg-slate-800 text-amber-400 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> تصدير كشف Excel
                  </button>
                </div>
              )}
            </div>

            <table className="w-full text-sm text-right border-collapse">
              <thead className="bg-slate-100 text-slate-700 border-b">
                <tr>
                  <th className="p-3">الدورة</th>
                  {isAdminUser && <th className="p-3">الاسم الرباعي</th>}
                  {isAdminUser && <th className="p-3">الرقم الجامعي</th>}
                  {isAdminUser && <th className="p-3">التخصص</th>}
                  {isAdminUser && <th className="p-3">المستوى</th>}
                  {isAdminUser && <th className="p-3">رقم الواتساب</th>}
                  <th className="p-3">الحالة</th>
                  <th className="p-3">الشهادة</th>
                  <th className="p-3">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredAdminEnrollments.map((enr) => (
                  <tr key={enr.id} className="hover:bg-slate-50/80">
                    <td className="p-3 font-bold text-slate-900">{enr.course_title}</td>
                    {isAdminUser && <td className="p-3 font-semibold">{enr.student_name}</td>}
                    {isAdminUser && <td className="p-3 font-mono text-xs">{enr.student_university_id}</td>}
                    {isAdminUser && <td className="p-3 text-xs">{enr.student_department || '—'}</td>}
                    {isAdminUser && <td className="p-3 text-xs font-bold">{enr.student_level ? `المستوى ${enr.student_level}` : '—'}</td>}
                    {isAdminUser && (
                      <td className="p-3 font-mono text-xs text-emerald-700 font-bold" dir="ltr">
                        {enr.student_phone || '—'}
                      </td>
                    )}
                    <td className="p-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        enr.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                        enr.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {enr.status === 'approved' ? (enr.attended ? 'أتمّ الدورة' : 'مقبول') : enr.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-xs">{enr.certificate_serial || '—'}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        {isAdminUser && enr.status === 'pending' && (
                          <>
                            <button onClick={() => handleReviewEnrollment(enr.id, 'approved')} className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> اعتماد
                            </button>
                            <button onClick={() => handleReviewEnrollment(enr.id, 'rejected')} className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                              <XCircle className="w-3.5 h-3.5" /> رفض
                            </button>
                          </>
                        )}
                        {isAdminUser && enr.status === 'approved' && !enr.attended && (
                          <button onClick={() => handleMarkCompleted(enr.id)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded-lg text-xs">
                            ✓ اعتماد الإتمام
                          </button>
                        )}
                        {isAdminUser && enr.status === 'approved' && enr.attended && !enr.certificate_serial && (
                          <button onClick={() => handleIssueCertificate(enr.id)} className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1 rounded-lg text-xs flex items-center gap-1">
                            <Award className="w-3.5 h-3.5" /> إصدار وإرسال PDF
                          </button>
                        )}
                        {enr.certificate_pdf && (
                          <a
                            href={enr.certificate_pdf.startsWith('http') ? enr.certificate_pdf : `${(import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace('/api', '')}${enr.certificate_pdf}`}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-slate-800 hover:bg-slate-900 text-amber-400 font-bold px-3 py-1 rounded-lg text-xs inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" /> تحميل PDF
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== OFFICIAL COURSE REGISTRATION MODAL ==================== */}
      {enrollModalCourse && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-7 sm:p-8 shadow-2xl relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setEnrollModalCourse(null)}
              className="absolute top-5 left-5 text-slate-400 hover:text-slate-700"
            >
              <XCircle className="w-6 h-6" />
            </button>

            <div className="mb-5 border-b border-slate-100 pb-4">
              <span className="inline-block bg-blue-50 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full mb-2">
                استمارة قيد رسمية • الجمعية العلمية
              </span>
              <h3 className="text-xl font-black text-slate-900">{enrollModalCourse.title}</h3>
              <p className="text-xs text-slate-500 mt-1">
                يرجى تعبئة بياناتك بدقة لاعتماد طلبك وإضافتك في كشوفات الدورة ومجموعة الواتساب الرسمية
              </p>
            </div>

            {enrollFormError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-bold text-center">
                {enrollFormError}
              </div>
            )}

            <form onSubmit={handleOfficialCourseSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الرباعي الكامل (كما سيظهر في الشهادة) *</label>
                <input
                  required
                  placeholder="مثال: قصي يحيى علي العصيمي"
                  value={enrollForm.full_name}
                  onChange={(e) => setEnrollForm({ ...enrollForm, full_name: e.target.value })}
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الرقم الجامعي *</label>
                  <input
                    required
                    disabled={Boolean(user)}
                    placeholder="مثال: 202410150"
                    value={enrollForm.university_id}
                    onChange={(e) => setEnrollForm({ ...enrollForm, university_id: e.target.value })}
                    className="w-full border border-slate-300 disabled:bg-slate-100 rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">رقم الواتساب (لإضافتك للمجموعة) *</label>
                  <input
                    required
                    type="tel"
                    placeholder="77xxxxxxx"
                    value={enrollForm.phone}
                    onChange={(e) => setEnrollForm({ ...enrollForm, phone: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">التخصص / القسم الأكاديمي *</label>
                  <select
                    value={enrollForm.department}
                    onChange={(e) => setEnrollForm({ ...enrollForm, department: e.target.value })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                  >
                    <option value="cyber">الأمن السيبراني</option>
                    <option value="ai">الذكاء الاصطناعي</option>
                    <option value="cs">علوم الحاسوب</option>
                    <option value="it">تقنية المعلومات</option>
                    <option value="is">نظم المعلومات</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">المستوى الدراسي *</label>
                  <select
                    value={enrollForm.academic_level}
                    onChange={(e) => setEnrollForm({ ...enrollForm, academic_level: Number(e.target.value) })}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                  >
                    <option value={1}>المستوى الأول</option>
                    <option value={2}>المستوى الثاني</option>
                    <option value={3}>المستوى الثالث</option>
                    <option value={4}>المستوى الرابع</option>
                  </select>
                </div>
              </div>

              {!user && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني (لاستلام الشهادة) *</label>
                    <input
                      required
                      type="email"
                      placeholder="name@gmail.com"
                      value={enrollForm.email}
                      onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">كلمة مرور لمتابعة طلبك *</label>
                    <input
                      required
                      type="password"
                      minLength={6}
                      placeholder="6 أحرف على الأقل"
                      value={enrollForm.password}
                      onChange={(e) => setEnrollForm({ ...enrollForm, password: e.target.value })}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={enrollSubmitting}
                  className="w-full bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white py-3 rounded-xl font-extrabold text-sm transition shadow-lg shadow-blue-700/20"
                >
                  {enrollSubmitting ? 'جاري إرسال الاستمارة...' : 'إرسال استمارة التسجيل للمراجعة والاعتماد'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== AUTH MODAL ==================== */}
      {authOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 sm:p-8 shadow-2xl border border-slate-100 relative my-8">
            <button
              onClick={() => {
                resetAuthModalState(false);
                setAuthOpen(false);
              }}
              className="absolute top-5 left-5 text-slate-400 hover:text-slate-700 transition"
            >
              <XCircle className="w-6 h-6" />
            </button>

            <div className="text-center mb-5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {googlePendingProfile
                  ? 'إكمال ملفك الجامعي'
                  : otpStep
                  ? 'تأكيد البريد الإلكتروني'
                  : isRegisterMode
                  ? 'إنشاء حساب جامعي جديد'
                  : 'بوابة الدخول الموحدة'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                الجمعية العلمية - كلية تكنولوجيا المعلومات وعلوم الحاسوب
              </p>
            </div>

            {!googlePendingProfile && !otpStep && (
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-2xl mb-5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => resetAuthModalState(false)}
                  className={`py-2.5 rounded-xl transition ${
                    !isRegisterMode ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  تسجيل الدخول (Sign In)
                </button>
                <button
                  type="button"
                  onClick={() => resetAuthModalState(true)}
                  className={`py-2.5 rounded-xl transition ${
                    isRegisterMode ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  حساب جديد (Sign Up)
                </button>
              </div>
            )}

            {authError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-700 rounded-xl text-xs font-medium text-center">
                {authError}
              </div>
            )}
            {authSuccessMsg && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl text-xs font-medium text-center">
                {authSuccessMsg}
              </div>
            )}

            {googlePendingProfile ? (
              <form onSubmit={handleGoogleProfileComplete} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
                  Google: <strong className="text-blue-800">{googlePendingProfile.email}</strong>
                </div>
                <input
                  required
                  placeholder="الرقم الجامعي (202410150)"
                  value={authForm.university_id}
                  onChange={(e) => setAuthForm({ ...authForm, university_id: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                />
                <input
                  required
                  placeholder="رقم الواتساب / الهاتف"
                  value={authForm.phone}
                  onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={authForm.department}
                    onChange={(e) => setAuthForm({ ...authForm, department: e.target.value })}
                    className="border border-slate-200 rounded-xl px-3 py-3 text-sm bg-white"
                  >
                    <option value="cyber">الأمن السيبراني</option>
                    <option value="ai">الذكاء الاصطناعي</option>
                    <option value="cs">علوم الحاسوب</option>
                    <option value="it">تقنية المعلومات</option>
                    <option value="is">نظم المعلومات</option>
                  </select>
                  <select
                    value={authForm.academic_level}
                    onChange={(e) => setAuthForm({ ...authForm, academic_level: Number(e.target.value) })}
                    className="border border-slate-200 rounded-xl px-3 py-3 text-sm bg-white"
                  >
                    <option value={1}>المستوى الأول</option>
                    <option value={2}>المستوى الثاني</option>
                    <option value={3}>المستوى الثالث</option>
                    <option value={4}>المستوى الرابع</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-3 rounded-xl font-bold transition shadow-lg shadow-blue-600/20"
                >
                  {authLoading ? '...' : 'إكمال التسجيل والدخول'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                {otpStep ? (
                  <>
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-center leading-relaxed">
                      أدخل رمز التحقق (6 أرقام) المرسل إلى:
                      <div className="font-bold text-slate-900 mt-1" dir="ltr">{authForm.email}</div>
                    </div>
                    <input
                      required
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      placeholder="000000"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full border-2 border-blue-200 focus:border-blue-600 rounded-2xl px-4 py-3.5 text-center text-2xl font-extrabold tracking-[0.45em] focus:outline-none"
                      dir="ltr"
                    />
                    <button
                      type="submit"
                      disabled={authLoading || otpCode.length !== 6}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white py-3 rounded-xl font-bold transition shadow-lg shadow-emerald-600/20"
                    >
                      {authLoading ? '...' : 'تأكيد الرمز وإنشاء الحساب'}
                    </button>
                    <div className="flex items-center justify-between text-xs pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep(false);
                          setOtpCode('');
                          setAuthSuccessMsg('');
                        }}
                        className="text-slate-500 hover:text-slate-800 underline"
                      >
                        تعديل البيانات
                      </button>
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={async () => {
                          setAuthError('');
                          setAuthLoading(true);
                          try {
                            const res = await api.post('/auth/send-otp/', authForm);
                            setAuthSuccessMsg(res.data.detail || 'OTP sent.');
                          } catch (err: any) {
                            setAuthError(err.response?.data?.detail || 'Error resending OTP.');
                          } finally {
                            setAuthLoading(false);
                          }
                        }}
                        className="text-blue-600 font-bold hover:underline"
                      >
                        إعادة إرسال الرمز
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <input
                      required
                      placeholder="الرقم الجامعي (202410150)"
                      value={authForm.university_id}
                      onChange={(e) => setAuthForm({ ...authForm, university_id: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                    />
                    {isRegisterMode && (
                      <>
                        <input
                          required
                          placeholder="الاسم الرباعي الكامل"
                          value={authForm.full_name}
                          onChange={(e) => setAuthForm({ ...authForm, full_name: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                        />
                        <input
                          required
                          type="email"
                          placeholder="البريد الإلكتروني"
                          value={authForm.email}
                          onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                        />
                        <input
                          required
                          placeholder="رقم الواتساب / الهاتف"
                          value={authForm.phone}
                          onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                          className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <select
                            value={authForm.department}
                            onChange={(e) => setAuthForm({ ...authForm, department: e.target.value })}
                            className="border border-slate-200 rounded-xl px-3 py-3 text-sm bg-white"
                          >
                            <option value="cyber">الأمن السيبراني</option>
                            <option value="ai">الذكاء الاصطناعي</option>
                            <option value="cs">علوم الحاسوب</option>
                            <option value="it">تقنية المعلومات</option>
                            <option value="is">نظم المعلومات</option>
                          </select>
                          <select
                            value={authForm.academic_level}
                            onChange={(e) => setAuthForm({ ...authForm, academic_level: Number(e.target.value) })}
                            className="border border-slate-200 rounded-xl px-3 py-3 text-sm bg-white"
                          >
                            <option value={1}>المستوى الأول</option>
                            <option value={2}>المستوى الثاني</option>
                            <option value={3}>المستوى الثالث</option>
                            <option value={4}>المستوى الرابع</option>
                          </select>
                        </div>
                      </>
                    )}
                    <input
                      required
                      type="password"
                      placeholder="كلمة المرور (6 أحرف فأكثر)"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-3 rounded-xl font-bold transition shadow-lg shadow-blue-600/20"
                    >
                      {authLoading
                        ? '...'
                        : isRegisterMode
                        ? 'إرسال رمز التحقق إلى البريد'
                        : 'تسجيل الدخول'}
                    </button>
                  </>
                )}
              </form>
            )}

            {!googlePendingProfile && !otpStep && (
              <>
                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-400 font-medium">أو المتابعة عبر</span>
                  </div>
                </div>
                <div className="flex justify-center">
                  <div id="google-signin-btn" className="min-h-[42px]" />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-[#040914] text-slate-400 border-t border-white/10 pt-14 pb-8 px-4 mt-20">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-10 pb-10 border-b border-white/10 text-sm">
          <div className="space-y-3">
            <h4 className="text-white font-black text-lg">الجمعية العلمية — كلية تكنولوجيا المعلومات</h4>
            <p className="text-xs leading-relaxed text-slate-400">
              الكيان الطلابي الأكاديمي الرسمي لطلاب كلية تكنولوجيا المعلومات وعلوم الحاسوب بجامعة إقليم سبأ. نسعى لصناعة بيئة تقنية محفزة للإبداع والتميز.
            </p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3">روابط سريعة</h4>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => setActiveTab('home')} className="hover:text-amber-400 transition">الرئيسية والهوية المؤسسية</button></li>
              <li><button onClick={() => setActiveTab('achievements')} className="hover:text-amber-400 transition">سجل الإنجازات الموثق (2024–2026)</button></li>
              <li><button onClick={() => setActiveTab('courses')} className="hover:text-amber-400 transition">الدورات التدريبية المتاحة</button></li>
              <li><button onClick={() => setActiveTab('verify')} className="hover:text-amber-400 transition">التحقق من الشهادات الإلكترونية</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3">التواصل والاعتماد</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              مقر الكلية — جامعة إقليم سبأ، مأرب<br />
              جميع الشهادات الصادرة عبر المنصة محمية برمز تحقق رقمي QR ورقم تسلسلي فريد.
            </p>
          </div>
        </div>
        <div className="text-center text-xs pt-6 text-slate-500">
          © {new Date().getFullYear()} الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب، جامعة إقليم سبأ. جميع الحقوق محفوظة.
        </div>
      </footer>
    </div>
  );
}

export default App;