import json
import os
import urllib.parse
import urllib.request
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from accounts.models import User


def verify_google_id_token(id_token: str) -> dict | None:
    expected_client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
    url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + urllib.parse.quote(id_token)
    try:
        with urllib.request.urlopen(url, timeout=10) as resp:
            if resp.status != 200:
                return None
            data = json.loads(resp.read().decode("utf-8"))
            if expected_client_id and data.get("aud") != expected_client_id:
                return None
            if data.get("email_verified") not in (True, "true"):
                return None
            return data
    except Exception:
        return None


@api_view(["POST"])
@permission_classes([AllowAny])
def google_auth_view(request):
    id_token = (request.data.get("credential") or "").strip()
    if not id_token:
        return Response({"detail": "رمز المصادقة من Google مطلوب."}, status=status.HTTP_400_BAD_REQUEST)

    google_data = verify_google_id_token(id_token)
    if not google_data:
        return Response({"detail": "فشل التحقق من حساب Google."}, status=status.HTTP_401_UNAUTHORIZED)

    email = (google_data.get("email") or "").strip().lower()
    full_name = (google_data.get("name") or email.split("@")[0]).strip()

    user = User.objects.filter(email__iexact=email).first()
    if user:
        refresh = RefreshToken.for_user(user)
        return Response({
            "status": "authenticated",
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        })

    university_id = (request.data.get("university_id") or "").strip()
    if not university_id:
        return Response({
            "status": "needs_profile",
            "email": email,
            "full_name": full_name,
        })

    if User.objects.filter(university_id=university_id).exists():
        return Response({"detail": "هذا الرقم الجامعي مسجّل مسبقاً لحساب آخر."}, status=status.HTTP_400_BAD_REQUEST)

    department = (request.data.get("department") or "cyber").strip()
    academic_level = int(request.data.get("academic_level") or 1)
    phone = (request.data.get("phone") or "").strip()

    user = User.objects.create_user(
        university_id=university_id,
        email=email,
        full_name=full_name,
        password=None,
        department=department,
        academic_level=academic_level,
        phone=phone,
    )
    user.set_unusable_password()
    user.save(update_fields=["password"])

    refresh = RefreshToken.for_user(user)
    return Response({
        "status": "authenticated",
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }, status=status.HTTP_201_CREATED)