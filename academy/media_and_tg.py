import os
from django.conf import settings
from django.http import FileResponse, Http404
from django.views.static import serve
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import Certificate
from .certificates import generate_certificate_assets


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_telegram_token_view(request):
    token = request.user.generate_telegram_token()
    return Response({"link_token": token})


def serve_media_with_cert_recovery(request, path):
    full_path = os.path.join(settings.MEDIA_ROOT, path)
    if os.path.exists(full_path):
        return serve(request, path, document_root=settings.MEDIA_ROOT)

    # إذا كان الملف المطلوب شهادة PDF غير موجودة على القرص المؤقت، نعيد توليدها فوراً
    if path.startswith("certificates/pdfs/") and path.endswith(".pdf"):
        filename = os.path.basename(path)
        serial_prefix = filename.split("_")[0]
        cert = Certificate.objects.filter(serial_number=serial_prefix).first()
        if cert:
            generate_certificate_assets(cert)
            if cert.pdf_file and os.path.exists(cert.pdf_file.path):
                return FileResponse(open(cert.pdf_file.path, "rb"), content_type="application/pdf")

    raise Http404("File not found")