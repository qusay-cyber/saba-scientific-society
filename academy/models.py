from django.db import models

# Create your models here.
import uuid
from datetime import datetime
from django.conf import settings
from django.db import models


class Course(models.Model):
    class Status(models.TextChoices):
        OPEN = 'open', 'متاح للتسجيل'
        CLOSED = 'closed', 'مغلق'
        COMPLETED = 'completed', 'مكتمل'

    title = models.CharField(max_length=200, verbose_name='عنوان الدورة / الفعالية')
    description = models.TextField(verbose_name='الوصف والمحاور')
    instructor = models.CharField(max_length=150, verbose_name='المدرب / المحاضر')
    location = models.CharField(max_length=150, default='القاعة الكبرى - كلية تكنولوجيا المعلومات')
    prerequisites = models.TextField(blank=True, verbose_name='شروط ومتطلبات الالتحاق')

    start_date = models.DateTimeField(verbose_name='تاريخ البداية')
    end_date = models.DateTimeField(verbose_name='تاريخ النهاية')
    max_seats = models.PositiveIntegerField(default=50, verbose_name='الحد الأقصى للمقاعد')
    requires_approval = models.BooleanField(default=True, verbose_name='يتطلب موافقة الإدارة')
    members_only = models.BooleanField(default=False, verbose_name='مخصص لأعضاء الجمعية فقط')

    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    cover_image = models.ImageField(upload_to='courses/', blank=True, null=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def approved_count(self):
        return self.enrollments.filter(status=Enrollment.Status.APPROVED).count()

    @property
    def remaining_seats(self):
        return max(0, self.max_seats - self.approved_count)

    def __str__(self):
        return self.title


class Enrollment(models.Model):
    class Status(models.TextChoices):
        PENDING = 'pending', 'قيد المراجعة'
        APPROVED = 'approved', 'مقبول'
        REJECTED = 'rejected', 'مرفوض'

    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='enrollments')
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='enrollments')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    rejection_reason = models.CharField(max_length=255, blank=True)
    attended = models.BooleanField(default=False, verbose_name='تم اعتماد الحضور')

    registered_at = models.DateTimeField(auto_now_add=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_enrollments'
    )

    class Meta:
        unique_together = ('student', 'course')
        ordering = ['-registered_at']

    def __str__(self):
        return f"{self.student.full_name} -> {self.course.title}"


class Certificate(models.Model):
    serial_number = models.CharField(max_length=40, unique=True, editable=False)
    enrollment = models.OneToOneField(Enrollment, on_delete=models.CASCADE, related_name='certificate')
    pdf_file = models.FileField(upload_to='certificates/pdfs/', blank=True, null=True)
    qr_image = models.ImageField(upload_to='certificates/qrs/', blank=True, null=True)
    issued_at = models.DateTimeField(auto_now_add=True)
    is_valid = models.BooleanField(default=True)

    def save(self, *args, **kwargs):
        if not self.serial_number:
            year = datetime.now().year
            short_uid = uuid.uuid4().hex[:6].upper()
            self.serial_number = f"SABA-IT-{year}-{short_uid}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.serial_number} - {self.enrollment.student.full_name}"


class Announcement(models.Model):
    title = models.CharField(max_length=200)
    content = models.TextField()
    category = models.CharField(max_length=50, default='إعلان عام')
    is_pinned = models.BooleanField(default=False)
    sent_to_telegram = models.BooleanField(default=False)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-is_pinned', '-created_at']


class AuditLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=255)
    target = models.CharField(max_length=150)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

from django.db import models

class Achievement(models.Model):
    CATEGORY_CHOICES = [
        ('courses', 'الدورات العلمية والتقوية'),
        ('activities', 'الأنشطة الطلابية والمبادرات'),
        ('sports', 'البطولات والأنشطة الرياضية'),
    ]
    YEAR_CHOICES = [
        ('2024', '2024'),
        ('2025', '2025'),
        ('2026', '2026'),
        ('2027', '2027'),
    ]

    title = models.CharField(max_length=200, verbose_name="عنوان الإنجاز أو الدورة")
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='courses')
    year = models.CharField(max_length=4, choices=YEAR_CHOICES, default='2026')
    target_audience = models.CharField(max_length=150, default="جميع أقسام الكلية", verbose_name="الفئة / القسم المستهدف")
    trainer_or_badge = models.CharField(max_length=150, blank=True, verbose_name="المدرب أو النتيجة المحققة")
    description = models.TextField(verbose_name="التفاصيل والمحاور")
    display_order = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-year', 'category', 'display_order', '-id']

    def __str__(self):
        return f"[{self.year}] {self.title}"

from .otp_auth import EmailVerificationOTP  # noqa: F401


class Notification(models.Model):
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=200)
    message = models.TextField()
    notif_type = models.CharField(max_length=30, default='info')
    link_tab = models.CharField(max_length=50, default='dashboard')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.recipient.full_name}: {self.title}"
