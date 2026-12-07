from django.contrib import admin
from django.urls import path, include, re_path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from accounts.views import LeadershipMemberViewSet
from academy.views import (
    CourseViewSet, EnrollmentViewSet, AnnouncementViewSet,
    StudentRegisterView, MeProfileView, PublicCertificateVerifyView,
    AchievementViewSet, UserManagementViewSet, NotificationViewSet
)
from academy.telegram_webhook import telegram_webhook
from academy.media_and_tg import generate_telegram_token_view, serve_media_with_cert_recovery
from academy.otp_auth import send_registration_otp, verify_otp_and_register
from academy.google_oauth import google_auth_view

class UniversityTokenSerializer(TokenObtainPairSerializer):
    username_field = 'university_id'

class UniversityTokenView(TokenObtainPairView):
    serializer_class = UniversityTokenSerializer

router = DefaultRouter()
router.register(r'courses', CourseViewSet, basename='courses')
router.register(r'enrollments', EnrollmentViewSet, basename='enrollments')
router.register(r'announcements', AnnouncementViewSet, basename='announcements')
router.register(r'leadership', LeadershipMemberViewSet, basename='leadership')
router.register(r'achievements', AchievementViewSet, basename='achievements')

urlpatterns = [
    path('saba-sec-portal-99/', admin.site.urls),
    path('api/auth/register/', StudentRegisterView.as_view(), name='student-register'),
    path('api/auth/send-otp/', send_registration_otp, name='send-registration-otp'),
    path('api/auth/verify-register/', verify_otp_and_register, name='verify-otp-register'),
    path('api/auth/google/', google_auth_view, name='google-auth'),
    path('api/auth/login/', UniversityTokenView.as_view(), name='token-obtain'),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('api/auth/me/', MeProfileView.as_view(), name='me-profile'),
    path('api/auth/me/telegram_token/', generate_telegram_token_view, name='telegram-token'),
    path('api/certificates/verify/<str:serial_number>/', PublicCertificateVerifyView.as_view(), name='cert-verify'),
    path('api/telegram/webhook/', telegram_webhook, name='telegram-webhook'),
    path('api/', include(router.urls)),
    re_path(r'^media/(?P<path>.*)$', serve_media_with_cert_recovery),
]