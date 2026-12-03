from rest_framework import serializers
from accounts.models import User
from .models import Course, Enrollment, Certificate, Announcement


class UserProfileSerializer(serializers.ModelSerializer):
    is_committee = serializers.ReadOnlyField()

    class Meta:
        model = User
        fields = [
            'id', 'university_id', 'email', 'full_name', 'phone',
            'department', 'academic_level', 'role', 'is_member_approved',
            'is_committee', 'telegram_chat_id'
        ]
        read_only_fields = ['role', 'is_member_approved', 'telegram_chat_id']


class RegisterStudentSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['university_id', 'email', 'full_name', 'phone', 'department', 'academic_level', 'password']

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class CourseSerializer(serializers.ModelSerializer):
    approved_count = serializers.ReadOnlyField()
    remaining_seats = serializers.ReadOnlyField()

    class Meta:
        model = Course
        fields = '__all__'
        read_only_fields = ['created_by']


class EnrollmentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_university_id = serializers.CharField(source='student.university_id', read_only=True)
    student_department = serializers.CharField(source='student.get_department_display', read_only=True)
    student_level = serializers.IntegerField(source='student.academic_level', read_only=True)
    student_phone = serializers.CharField(source='student.phone', read_only=True)
    student_email = serializers.CharField(source='student.email', read_only=True)
    course_title = serializers.CharField(source='course.title', read_only=True)
    certificate_serial = serializers.CharField(source='certificate.serial_number', read_only=True, default=None)
    certificate_serial = serializers.CharField(source='certificate.serial_number', read_only=True, default=None)
    certificate_pdf = serializers.FileField(source='certificate.pdf_file', read_only=True, default=None)

    class Meta:
        model = Enrollment
        fields = '__all__'
        read_only_fields = ['student', 'status', 'attended', 'reviewed_by']


class CertificateVerifySerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='enrollment.student.full_name')
    university_id = serializers.CharField(source='enrollment.student.university_id')
    department = serializers.CharField(source='enrollment.student.get_department_display')
    course_title = serializers.CharField(source='enrollment.course.title')
    instructor = serializers.CharField(source='enrollment.course.instructor')
    course_end_date = serializers.DateTimeField(source='enrollment.course.end_date')

    class Meta:
        model = Certificate
        fields = [
            'serial_number', 'student_name', 'university_id', 'department',
            'course_title', 'instructor', 'course_end_date', 'issued_at', 'is_valid', 'pdf_file'
        ]


class AnnouncementSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.full_name', read_only=True)

    class Meta:
        model = Announcement
        fields = '__all__'
        read_only_fields = ['author', 'sent_to_telegram']