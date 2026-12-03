from django.db import models

# Create your models here.
import secrets
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, university_id, email, full_name, password=None, **extra_fields):
        if not university_id:
            raise ValueError('الرقم الجامعي مطلوب')
        if not email:
            raise ValueError('البريد الإلكتروني مطلوب')
        email = self.normalize_email(email)
        user = self.model(
            university_id=university_id.strip(),
            email=email,
            full_name=full_name.strip(),
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, university_id, email, full_name, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.SUPER_ADMIN)
        extra_fields.setdefault('is_member_approved', True)
        return self.create_user(university_id, email, full_name, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        STUDENT = 'student', 'طالب'
        COMMITTEE_ADMIN = 'committee_admin', 'مسؤول في الجمعية'
        SUPER_ADMIN = 'super_admin', 'مدير النظام'

    class Department(models.TextChoices):
        CYBERSECURITY = 'cyber', 'الأمن السيبراني'
        COMPUTER_SCIENCE = 'cs', 'علوم الحاسوب'
        IT = 'it', 'تقنية المعلومات'
        IS = 'is', 'نظم المعلومات'

    university_id = models.CharField(max_length=20, unique=True, verbose_name='الرقم الجامعي')
    email = models.EmailField(unique=True, verbose_name='البريد الإلكتروني')
    full_name = models.CharField(max_length=150, verbose_name='الاسم الرباعي')
    phone = models.CharField(max_length=20, blank=True, verbose_name='رقم الهاتف')
    department = models.CharField(max_length=20, choices=Department.choices, default=Department.CYBERSECURITY)
    academic_level = models.PositiveSmallIntegerField(default=1, verbose_name='المستوى الدراسي')

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    is_member_approved = models.BooleanField(default=False, verbose_name='عضوية معتمدة في الجمعية')

    # ربط بوت تيليجرام
    telegram_chat_id = models.CharField(max_length=50, blank=True, null=True, unique=True)
    telegram_link_token = models.CharField(max_length=32, blank=True, null=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = 'university_id'
    REQUIRED_FIELDS = ['email', 'full_name']

    def generate_telegram_token(self):
        self.telegram_link_token = secrets.token_hex(8)
        self.save(update_fields=['telegram_link_token'])
        return self.telegram_link_token

    @property
    def is_committee(self):
        return self.role in [self.Role.COMMITTEE_ADMIN, self.Role.SUPER_ADMIN]

    def __str__(self):
        return f"{self.full_name} ({self.university_id})"


# 1. حدّث خيارات الأقسام في User (أو حيثما عرّفت DEPARTMENT_CHOICES) لتشمل 5 أقسام:
DEPARTMENT_CHOICES = [
    ('cyber', 'الأمن السيبراني'),
    ('ai', 'الذكاء الاصطناعي'),
    ('cs', 'علوم الحاسوب'),
    ('it', 'تقنية المعلومات'),
    ('is', 'نظم المعلومات'),
]

# 2. أضف نموذج الهيكل التنظيمي للجمعية (الهيئة العليا + اللجان في الأقسام):
class LeadershipMember(models.Model):
    LEVEL_CHOICES = [
        ('supreme', 'الهيئة العليا للجمعية'),
        ('department', 'هيئة الجمعية في القسم'),
    ]
    DEPT_CHOICES = [
        ('all', 'على مستوى الكلية'),
        ('cyber', 'قسم الأمن السيبراني'),
        ('ai', 'قسم الذكاء الاصطناعي'),
        ('cs', 'قسم علوم الحاسوب'),
        ('it', 'قسم تقنية المعلومات'),
        ('is', 'قسم نظم المعلومات'),
    ]

    full_name = models.CharField(max_length=150, verbose_name="الاسم الكامل")
    role_title = models.CharField(max_length=150, verbose_name="المسمى الوظيفي / المنصب")
    level = models.CharField(max_length=20, choices=LEVEL_CHOICES, default='supreme')
    department = models.CharField(max_length=20, choices=DEPT_CHOICES, default='all')
    display_order = models.PositiveIntegerField(default=1, verbose_name="ترتيب الظهور")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['level', 'department', 'display_order']

    def __str__(self):
        return f"{self.full_name} - {self.role_title}"