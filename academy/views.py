from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, status, generics, serializers, permissions
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .models import Notification, Course, Enrollment, Certificate, Announcement, AuditLog, Achievement
from .serializers import (
    CourseSerializer, EnrollmentSerializer, CertificateVerifySerializer,
    AnnouncementSerializer, RegisterStudentSerializer, UserProfileSerializer
)
from .permissions import IsCommitteeOrReadOnly, IsCommitteeAdmin
from .services.certificates import generate_certificate_assets
from .services.telegram_service import (
    send_telegram_message,
    send_telegram_document,
    broadcast_announcement_to_channel
)
from .notifications import notify_enrollment_approved, notify_certificate_issued


def log_audit(request, action_text, target_text):
    ip = request.META.get('REMOTE_ADDR')
    AuditLog.objects.create(
        actor=request.user if request.user.is_authenticated else None,
        action=action_text,
        target=target_text,
        ip_address=ip
    )


class StudentRegisterView(generics.CreateAPIView):
    serializer_class = RegisterStudentSerializer
    permission_classes = [AllowAny]


class MeProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    @action(detail=False, methods=['post'])
    def telegram_token(self, request):
        token = request.user.generate_telegram_token()
        return Response({'link_token': token})


class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all().order_by('-created_at')
    serializer_class = CourseSerializer
    permission_classes = [IsCommitteeOrReadOnly]

    def perform_create(self, serializer):
        course = serializer.save(created_by=self.request.user)
        log_audit(self.request, 'إنشاء دورة جديدة', course.title)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def enroll(self, request, pk=None):
        with transaction.atomic():
            course = Course.objects.select_for_update().get(pk=pk)

            if course.status != Course.Status.OPEN:
                return Response({'detail': 'التسجيل مغلق لهذه الدورة.'}, status=status.HTTP_400_BAD_REQUEST)

            if course.members_only and not request.user.is_member_approved:
                return Response({'detail': 'هذه الدورة مخصصة لأعضاء الجمعية المعتمدين فقط.'}, status=status.HTTP_403_FORBIDDEN)

            if course.remaining_seats <= 0:
                return Response({'detail': 'عذراً، اكتملت المقاعد المتاحة.'}, status=status.HTTP_400_BAD_REQUEST)

            if Enrollment.objects.filter(student=request.user, course=course).exists():
                return Response({'detail': 'أنت مسجل مسبقاً في هذه الدورة.'}, status=status.HTTP_400_BAD_REQUEST)

            # تحديث بيانات الطالب الرسمية من استمارة التسجيل في الدورة
            full_name = (request.data.get('full_name') or '').strip()
            phone = (request.data.get('phone') or '').strip()
            department = (request.data.get('department') or '').strip()
            academic_level = request.data.get('academic_level')

            if not full_name or not phone or not department or not academic_level:
                return Response(
                    {'detail': 'يرجى استكمال جميع بيانات الاستمارة (الاسم الرباعي، التخصص، المستوى، ورقم الواتساب).'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            student = request.user
            student.full_name = full_name
            student.phone = phone
            student.department = department
            student.academic_level = int(academic_level)
            student.save(update_fields=['full_name', 'phone', 'department', 'academic_level'])

            enrollment = Enrollment.objects.create(
                student=student,
                course=course,
                status=Enrollment.Status.PENDING
            )
            return Response(EnrollmentSerializer(enrollment).data, status=status.HTTP_201_CREATED)



    @action(detail=True, methods=['get'], permission_classes=[IsCommitteeAdmin])
    def export_roster(self, request, pk=None):
        course = self.get_object()
        only_approved = request.query_params.get('only_approved') == '1'
        qs = course.enrollments.select_related('student').all().order_by('student__full_name')
        if only_approved:
            qs = qs.filter(status=Enrollment.Status.APPROVED)

        rows = []
        for idx, enr in enumerate(qs, start=1):
            cert = getattr(enr, 'certificate', None)
            rows.append({
                'index': idx,
                'full_name': enr.student.full_name,
                'university_id': enr.student.university_id,
                'department': enr.student.department,
                'academic_level': enr.student.academic_level,
                'phone': enr.student.phone or '',
                'email': enr.student.email or '',
                'status': enr.get_status_display(),
                'status_code': enr.status,
                'attended': 'حاضر / مجتاز' if enr.attended else 'لم يُعتمد بعد',
                'attended_bool': enr.attended,
                'certificate_serial': cert.serial_number if cert else '—',
                'registered_at': enr.registered_at.strftime('%Y-%m-%d %H:%M'),
            })

        log_audit(request, '????? ??? ???? (JSON/PDF)', f"{course.title} ({len(rows)} ????)")
        return Response({
            'course': {
                'id': course.id,
                'title': course.title,
                'instructor': course.instructor,
                'location': course.location,
                'start_date': course.start_date.strftime('%Y-%m-%d'),
                'end_date': course.end_date.strftime('%Y-%m-%d'),
                'max_seats': course.max_seats,
                'approved_count': course.approved_count,
            },
            'rows': rows
        })


class EnrollmentViewSet(viewsets.ModelViewSet):
    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_committee:
            return Enrollment.objects.select_related('student', 'course').all()
        return Enrollment.objects.select_related('course').filter(student=user)

    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def my_portfolio(self, request):
        user = request.user
        enrollments = (
            Enrollment.objects.filter(student=user)
            .select_related('course')
            .order_by('-registered_at')
        )
        items = []
        completed_count = 0
        certificates_count = 0
        for enr in enrollments:
            cert = getattr(enr, 'certificate', None)
            if enr.attended:
                completed_count += 1
            if cert and cert.is_valid:
                certificates_count += 1
            items.append({
                'id': enr.id,
                'course_title': enr.course.title,
                'instructor': enr.course.instructor,
                'location': enr.course.location,
                'start_date': enr.course.start_date.strftime('%Y-%m-%d'),
                'end_date': enr.course.end_date.strftime('%Y-%m-%d'),
                'status': enr.status,
                'status_display': enr.get_status_display(),
                'attended': enr.attended,
                'certificate_serial': cert.serial_number if (cert and cert.is_valid) else None,
                'issued_at': cert.issued_at.strftime('%Y-%m-%d') if (cert and cert.is_valid) else None,
            })

        return Response({
            'student': {
                'full_name': user.full_name,
                'university_id': user.university_id,
                'department': user.department,
                'academic_level': user.academic_level,
                'email': user.email,
                'phone': user.phone,
                'role': user.role,
            },
            'stats': {
                'total_enrollments': len(items),
                'completed_courses': completed_count,
                'issued_certificates': certificates_count,
            },
            'records': items,
        })

    @action(detail=True, methods=['post'], permission_classes=[IsCommitteeAdmin])
    def review(self, request, pk=None):
        with transaction.atomic():
            enrollment = Enrollment.objects.select_for_update().get(pk=pk)
            decision = request.data.get('status')
            reason = request.data.get('rejection_reason', '')

            if decision not in [Enrollment.Status.APPROVED, Enrollment.Status.REJECTED]:
                return Response({'detail': 'قرار غير صالح'}, status=status.HTTP_400_BAD_REQUEST)

            if decision == Enrollment.Status.APPROVED and enrollment.course.remaining_seats <= 0:
                return Response({'detail': 'لا توجد مقاعد شاغرة لاعتماد هذا الطلب.'}, status=status.HTTP_400_BAD_REQUEST)

            enrollment.status = decision
            enrollment.rejection_reason = reason
            enrollment.reviewed_by = request.user
            enrollment._skip_signal_notify = True
            enrollment.save()

            if decision == Enrollment.Status.APPROVED:
                email_sent, email_msg = notify_enrollment_approved(enrollment)

            if enrollment.student.telegram_chat_id:
                if decision == Enrollment.Status.APPROVED:
                    msg = f"✅ تم قبول تسجيلك في دورة: <b>{enrollment.course.title}</b>\n\nالمسؤول العلمي\nقصي العصيمي"
                else:
                    msg = f"❌ نعتذر، لم يتم قبول طلبك في دورة: <b>{enrollment.course.title}</b>\nالسبب: {reason}"
                send_telegram_message(enrollment.student.telegram_chat_id, msg)

            log_audit(request, f'مراجعة طلب تسجيل ({decision})', f"{enrollment.student.university_id} - {enrollment.course.title}")
            return Response(EnrollmentSerializer(enrollment).data)

    @action(detail=True, methods=['post'], permission_classes=[IsCommitteeAdmin])
    def mark_completed(self, request, pk=None):
        enrollment = get_object_or_404(Enrollment, pk=pk)
        if enrollment.status != Enrollment.Status.APPROVED:
            return Response({'detail': 'يجب أن يكون الطالب مقبولاً في الدورة أولاً.'}, status=status.HTTP_400_BAD_REQUEST)
        enrollment.attended = True
        enrollment.save(update_fields=['attended'])
        return Response(EnrollmentSerializer(enrollment).data)

    @action(detail=True, methods=['post'], permission_classes=[IsCommitteeAdmin])
    def issue_certificate(self, request, pk=None):
        enrollment = get_object_or_404(Enrollment, pk=pk)
        if not enrollment.attended:
            return Response({'detail': 'لا يمكن إصدار الشهادة قبل اعتماد إتمام الطالب للدورة أولاً.'}, status=status.HTTP_400_BAD_REQUEST)

        cert, created = Certificate.objects.get_or_create(enrollment=enrollment)
        generate_certificate_assets(cert)
        cert_email_sent, cert_email_msg = notify_certificate_issued(cert)

        if enrollment.student.telegram_chat_id and cert.pdf_file:
            send_telegram_document(
                enrollment.student.telegram_chat_id,
                cert.pdf_file.path,
                f"🎓 تهانينا {enrollment.student.full_name}!\nتم إصدار شهادتك في دورة: <b>{enrollment.course.title}</b>\nالرقم التسلسلي: <code>{cert.serial_number}</code>"
            )

        log_audit(request, 'إصدار شهادة إلكترونية', f"{cert.serial_number} -> {enrollment.student.full_name}")
        return Response({
            'message': 'تم اعتماد الحضور وإصدار الشهادة بنجاح',
            'serial_number': cert.serial_number,
            'pdf_url': request.build_absolute_uri(cert.pdf_file.url) if cert.pdf_file else None
        })


class PublicCertificateVerifyView(generics.RetrieveAPIView):
    queryset = Certificate.objects.select_related('enrollment__student', 'enrollment__course').all()
    serializer_class = CertificateVerifySerializer
    permission_classes = [AllowAny]
    lookup_field = 'serial_number'


class AnnouncementViewSet(viewsets.ModelViewSet):
    queryset = Announcement.objects.all()
    serializer_class = AnnouncementSerializer
    permission_classes = [IsCommitteeOrReadOnly]

    def perform_create(self, serializer):
        announcement = serializer.save(author=self.request.user)
        if broadcast_announcement_to_channel(announcement):
            announcement.sent_to_telegram = True
            announcement.save(update_fields=['sent_to_telegram'])


class AchievementSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = Achievement
        fields = '__all__'


class AchievementViewSet(viewsets.ModelViewSet):
    queryset = Achievement.objects.all()
    serializer_class = AchievementSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

from django.contrib.auth import get_user_model
from rest_framework import serializers as drf_serializers

class AdminUserManageSerializer(drf_serializers.ModelSerializer):
    is_committee = drf_serializers.BooleanField(read_only=True)

    class Meta:
        model = get_user_model()
        fields = [
            'id', 'university_id', 'email', 'full_name', 'phone',
            'department', 'academic_level', 'role', 'is_member_approved', 'is_committee'
        ]


class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = get_user_model().objects.all().order_by('-id')
    serializer_class = AdminUserManageSerializer
    permission_classes = [IsCommitteeAdmin]


class NotificationSerializer(drf_serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'title', 'message', 'notif_type', 'link_tab', 'is_read', 'created_at']


class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'status': 'ok'})

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({'status': 'ok'})
