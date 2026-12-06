import hashlib
import json
import os
import secrets
import urllib.request
from datetime import timedelta
from django.db import models
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from accounts.models import User


class EmailVerificationOTP(models.Model):
    email = models.EmailField(db_index=True)
    university_id = models.CharField(max_length=20)
    code_hash = models.CharField(max_length=64)
    attempts = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    @staticmethod
    def hash_code(code: str) -> str:
        return hashlib.sha256(code.encode("utf-8")).hexdigest()


def send_otp_email(to_email: str, full_name: str, otp_code: str) -> tuple[bool, str]:
    gmail_hook = os.environ.get("GMAIL_WEBHOOK_URL", "").strip()
    if not gmail_hook:
        return False, "رابط بوابة البريد (GMAIL_WEBHOOK_URL) غير مضاف في إعدادات السيرفر."

    html_body = f"""
    <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; max-width: 520px; margin: auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #0f172a, #1e3a8a); padding: 24px; text-align: center; color: #ffffff;">
        <h2 style="margin: 0; font-size: 20px;">الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب</h2>
        <p style="margin: 6px 0 0; font-size: 13px; color: #93c5fd;">جامعة إقليم سبأ</p>
      </div>
      <div style="padding: 28px; color: #1e293b; line-height: 1.7;">
        <p style="margin-top: 0;">مرحباً <strong>{full_name}</strong>،</p>
        <p>لإتمام إنشاء حسابك الجامعي في منصة الجمعية العلمية وتأكيد بريدك الإلكتروني، أدخل رمز التحقق التالي:</p>
        <div style="margin: 24px 0; text-align: center;">
          <span style="display: inline-block; background: #f1f5f9; border: 2px dashed #2563eb; color: #1e3a8a; font-size: 30px; font-weight: bold; letter-spacing: 8px; padding: 14px 28px; border-radius: 12px;">
            {otp_code}
          </span>
        </div>
        <p style="font-size: 13px; color: #64748b;">صلاحية الرمز <strong>10 دقائق</strong> فقط.</p>
      </div>
    </div>
    """
    payload = {
        "secret": "SABA_OTP_2026_SECRET",
        "to": to_email,
        "subject": f"رمز التحقق ({otp_code}) — منصة الجمعية العلمية",
        "html": html_body,
    }
    req = urllib.request.Request(
        gmail_hook,
        data=json.dumps(payload).encode("utf-8"),
        headers={"content-type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            res_data = json.loads(resp.read().decode("utf-8"))
            if res_data.get("ok"):
                return True, "تم إرسال رمز التحقق بنجاح"
            return False, f"خطأ من بوابة Gmail: {res_data.get('error')}"
    except Exception as e:
        return False, f"تعذر الإرسال عبر بوابة Gmail: {e}"


@api_view(["POST"])
@permission_classes([AllowAny])
def send_registration_otp(request):
    university_id = (request.data.get("university_id") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    full_name = (request.data.get("full_name") or "").strip()
    password = request.data.get("password") or ""

    if not university_id or not email or not full_name or len(password) < 6:
        return Response(
            {"detail": "يرجى تعبئة جميع الحقول والتأكد أن كلمة المرور 6 أحرف على الأقل."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(university_id=university_id).exists():
        return Response({"detail": "هذا الرقم الجامعي مسجّل مسبقاً."}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(email__iexact=email).exists():
        return Response({"detail": "هذا البريد الإلكتروني مستخدم في حساب آخر."}, status=status.HTTP_400_BAD_REQUEST)

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    EmailVerificationOTP.objects.filter(email=email).delete()
    EmailVerificationOTP.objects.create(
        email=email,
        university_id=university_id,
        code_hash=EmailVerificationOTP.hash_code(otp_code),
        expires_at=timezone.now() + timedelta(minutes=10),
    )

    ok, msg = send_otp_email(email, full_name, otp_code)
    if not ok:
        return Response({"detail": msg}, status=status.HTTP_502_BAD_GATEWAY)

    return Response({"detail": "تم إرسال رمز التحقق إلى بريدك الإلكتروني.", "email": email})


@api_view(["POST"])
@permission_classes([AllowAny])
def verify_otp_and_register(request):
    university_id = (request.data.get("university_id") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    full_name = (request.data.get("full_name") or "").strip()
    password = request.data.get("password") or ""
    department = (request.data.get("department") or "cyber").strip()
    academic_level = int(request.data.get("academic_level") or 1)
    phone = (request.data.get("phone") or "").strip()
    otp_code = (request.data.get("otp_code") or "").strip()

    otp_record = EmailVerificationOTP.objects.filter(email=email, university_id=university_id).order_by("-created_at").first()
    if not otp_record:
        return Response({"detail": "لم يتم العثور على طلب تحقق، يرجى طلب رمز جديد."}, status=status.HTTP_400_BAD_REQUEST)

    if timezone.now() > otp_record.expires_at:
        otp_record.delete()
        return Response({"detail": "انتهت صلاحية الرمز، يرجى طلب رمز جديد."}, status=status.HTTP_400_BAD_REQUEST)

    if otp_record.attempts >= 5:
        otp_record.delete()
        return Response({"detail": "تجاوزت الحد المسموح للمحاولات، اطلب رمزاً جديداً."}, status=status.HTTP_429_TOO_MANY_REQUESTS)

    if otp_record.code_hash != EmailVerificationOTP.hash_code(otp_code):
        otp_record.attempts += 1
        otp_record.save(update_fields=["attempts"])
        return Response({"detail": f"رمز التحقق غير صحيح. المحاولات المتبقية: {5 - otp_record.attempts}"}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(university_id=university_id).exists() or User.objects.filter(email__iexact=email).exists():
        return Response({"detail": "الحساب مسجل مسبقاً."}, status=status.HTTP_400_BAD_REQUEST)

    user = User.objects.create_user(
        university_id=university_id,
        email=email,
        full_name=full_name,
        password=password,
        department=department,
        academic_level=academic_level,
        phone=phone,
    )
    otp_record.delete()

    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "detail": "تم تأكيد البريد وإنشاء الحساب بنجاح!",
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        },
        status=status.HTTP_201_CREATED,
    )