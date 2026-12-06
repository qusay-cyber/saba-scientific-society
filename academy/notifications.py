import base64
import json
import os
import urllib.request
from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver


def _send_via_gmail_webhook(
    to_email: str,
    subject: str,
    html_body: str,
    attachment_path: str | None = None,
    attachment_name: str = "certificate.pdf",
) -> tuple[bool, str]:
    gmail_hook = os.environ.get("GMAIL_WEBHOOK_URL", "").strip()
    if not gmail_hook or not to_email:
        msg = "GMAIL_WEBHOOK_URL or student email missing"
        print(f"[Email Webhook]: {msg}")
        return False, msg

    payload = {
        "secret": "SABA_OTP_2026_SECRET",
        "to": to_email,
        "subject": subject,
        "html": html_body,
    }

    if attachment_path and os.path.exists(attachment_path) and os.path.getsize(attachment_path) < 450_000:
        try:
            with open(attachment_path, "rb") as f:
                payload["pdfBase64"] = base64.b64encode(f.read()).decode("ascii")
                payload["pdfName"] = attachment_name
        except Exception as e:
            print(f"[Email Attachment Read Error]: {e}")

    req = urllib.request.Request(
        gmail_hook,
        data=json.dumps(payload).encode("utf-8"),
        headers={"content-type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            res_data = json.loads(resp.read().decode("utf-8"))
            print(f"[Email Webhook Result -> {to_email}]: {res_data}")
            if res_data.get("ok"):
                return True, "sent"
            return False, str(res_data.get("error", "unknown"))
    except Exception as e:
        print(f"[Email Webhook Error -> {to_email}]: {e}")
        return False, str(e)


def notify_enrollment_approved(enrollment) -> tuple[bool, str]:
    student = enrollment.student
    if not student.email:
        return False, "no_student_email"
    course = enrollment.course
    start_str = course.start_date.strftime("%Y-%m-%d  |  %H:%M") if course.start_date else "يُعلن عبر المنصة"
    subject = f"إشعار قبول رسمي — {course.title} | الجمعية العلمية"

    html_body = f"""
    <div dir="rtl" style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; background-color: #f1f5f9; padding: 28px 14px;">
      <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 18px; overflow: hidden; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12); border: 1px solid #cbd5e1;">
        <div style="background: linear-gradient(135deg, #090d16 0%, #0f172a 55%, #1e3a8a 100%); padding: 30px 24px; text-align: center; border-bottom: 4px solid #d97706;">
          <div style="display: inline-block; background: rgba(217, 119, 6, 0.18); border: 1px solid rgba(251, 191, 36, 0.45); color: #fbbf24; font-size: 11px; font-weight: bold; padding: 4px 14px; border-radius: 999px; margin-bottom: 10px;">
            إشعار اعتماد مقعد تدريبي
          </div>
          <h1 style="margin: 0; font-size: 21px; color: #ffffff; font-weight: 800;">الجمعية العلمية</h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #cbd5e1;">كلية تكنولوجيا المعلومات وعلوم الحاسوب — جامعة إقليم سبأ</p>
        </div>

        <div style="padding: 32px 28px; color: #1e293b; line-height: 1.85; font-size: 15px;">
          <p style="margin-top: 0; font-size: 16px;">الأخ الطالب / <strong>{student.full_name}</strong>،</p>
          <p style="color: #334155;">تحية العلم والريادة التقنية، وبعد،،</p>
          <p>
            يسرّ <strong>الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب</strong> أن تبارك لك <strong>اعتماد قبولك الرسمي</strong> ضمن النخبة المشاركة في البرنامج التدريبي النوعي، وذلك بعد استيفاء معايير المفاضلة والمقاعد المتاحة:
          </p>

          <div style="background: linear-gradient(to left, #f8fafc, #eff6ff); border-right: 4px solid #1d4ed8; border-radius: 12px; padding: 18px 20px; margin: 22px 0; border: 1px solid #dbeafe;">
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #0f172a;">
              <tr>
                <td style="padding: 6px 0; color: #475569; width: 34%;"><strong>البرنامج التدريبي:</strong></td>
                <td style="padding: 6px 0; font-weight: 700; color: #1e3a8a;">{course.title}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #475569;"><strong>المدرب / المحاضر:</strong></td>
                <td style="padding: 6px 0; font-weight: 600;">{course.instructor}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #475569;"><strong>مقر الانعقاد:</strong></td>
                <td style="padding: 6px 0; font-weight: 600;">{course.location}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #475569;"><strong>موعد الانطلاق:</strong></td>
                <td style="padding: 6px 0; font-weight: 700; color: #b45309;" dir="ltr">{start_str}</td>
              </tr>
            </table>
          </div>

          <p style="font-size: 14px; color: #475569; background: #fffbeb; border: 1px solid #fde68a; padding: 12px 16px; border-radius: 10px;">
            <strong>تنويه تنظيمي:</strong> نؤكد على أهمية الحضور المبكر والانضباط طيلة أيام البرنامج؛ حيث يُعدّ استيفاء نسبة الحضور والتطبيق العملي شرطاً أساسياً لمنح الشهادة المعتمدة من الجمعية العلمية.
          </p>

          <div style="text-align: center; margin: 28px 0 12px;">
            <a href="https://sage-speculoos-db95e1.netlify.app" style="display: inline-block; background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #ffffff; text-decoration: none; padding: 13px 30px; border-radius: 12px; font-weight: bold; font-size: 14px;">
              الانتقال إلى بوابة الطالب في المنصة
            </a>
          </div>

          <div style="margin-top: 32px; padding-top: 18px; border-top: 1px solid #e2e8f0; text-align: left;">
            <p style="margin: 0; font-size: 14px; font-weight: 800; color: #0f172a;">لجنة التدريب والتأهيل — الجمعية العلمية</p>
            <p style="margin: 4px 0 0; font-size: 15px; font-weight: 800; color: #1e3a8a;">م. قصي العصيمي</p>
          </div>
        </div>

        <div style="background: #0f172a; padding: 14px 20px; text-align: center; color: #94a3b8; font-size: 11px;">
          الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب | جامعة إقليم سبأ
        </div>
      </div>
    </div>
    """
    return _send_via_gmail_webhook(student.email, subject, html_body)


def notify_certificate_issued(certificate) -> tuple[bool, str]:
    enrollment = certificate.enrollment
    student = enrollment.student
    if not student.email:
        return False, "no_student_email"
    course = enrollment.course
    backend_url = os.environ.get("RENDER_EXTERNAL_URL", "https://saba-scientific-society.onrender.com").rstrip("/")
    cert_pdf_url = f"{backend_url}{certificate.pdf_file.url}" if certificate.pdf_file else "https://sage-speculoos-db95e1.netlify.app"
    subject = f"تهنئة رسمية وإصدار شهادة إتمام — {course.title} ({certificate.serial_number})"

    html_body = f"""
    <div dir="rtl" style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; background-color: #f1f5f9; padding: 28px 14px;">
      <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 18px; overflow: hidden; box-shadow: 0 12px 32px rgba(6, 78, 59, 0.14); border: 1px solid #cbd5e1;">
        <div style="background: linear-gradient(135deg, #052e2b 0%, #064e3b 55%, #047857 100%); padding: 32px 24px; text-align: center; border-bottom: 4px solid #d97706;">
          <div style="display: inline-block; background: rgba(251, 191, 36, 0.18); border: 1px solid rgba(251, 191, 36, 0.55); color: #fcd34d; font-size: 11px; font-weight: bold; padding: 4px 16px; border-radius: 999px; margin-bottom: 10px;">
            وثيقة استحقاق وتهنئة رسمية
          </div>
          <h1 style="margin: 0; font-size: 22px; color: #ffffff; font-weight: 800;">الجمعية العلمية</h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #a7f3d0;">كلية تكنولوجيا المعلومات وعلوم الحاسوب — جامعة إقليم سبأ</p>
        </div>

        <div style="padding: 32px 28px; color: #1e293b; line-height: 1.85; font-size: 15px;">
          <p style="margin-top: 0; font-size: 16px;">الأخ الخريج المتميز / <strong>{student.full_name}</strong>،</p>
          <p style="color: #065f46; font-weight: 600;">يسرّنا أن نرفع إليك أسمى آيات التهاني والتبريكات،،</p>
          <p>
            تتقدم <strong>الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب — جامعة إقليم سبأ</strong> ببالغ الفخر والاعتزاز بتهنئتك بمناسبة اجتيازك بنجاح وتفوّق كافة المتطلبات العلمية والتطبيقية للبرنامج التدريبي:
          </p>

          <div style="background: linear-gradient(to left, #f0fdf4, #ecfdf5); border-right: 4px solid #059669; border-radius: 12px; padding: 20px; margin: 22px 0; border: 1px solid #a7f3d0;">
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #064e3b;">
              <tr>
                <td style="padding: 6px 0; color: #374151; width: 38%;"><strong>البرنامج المنجز:</strong></td>
                <td style="padding: 6px 0; font-weight: 800; color: #064e3b;">{course.title}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #374151;"><strong>الرقم التسلسلي للشهادة:</strong></td>
                <td style="padding: 6px 0;">
                  <span style="display: inline-block; background: #ffffff; border: 1px dashed #059669; color: #047857; padding: 3px 12px; border-radius: 8px; font-family: monospace; font-size: 14px; font-weight: bold;" dir="ltr">
                    {certificate.serial_number}
                  </span>
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #374151;"><strong>حالة الاعتماد:</strong></td>
                <td style="padding: 6px 0; font-weight: 700; color: #b45309;">معتمدة وموثّقة برمز تحقق رقمي (QR)</td>
              </tr>
            </table>
          </div>

          <p style="font-size: 14px; color: #334155;">
            نرفق لك طي هذه الرسالة نسختك الرسمية المعتمدة بصيغة <strong>PDF</strong>، كما يمكنك استعراضها وتحميلها في أي وقت عبر زر التحميل المباشر أدناه أو من خلال لوحة إنجازاتك في المنصة.
          </p>

          <div style="text-align: center; margin: 28px 0 12px;">
            <a href="{cert_pdf_url}" style="display: inline-block; background: linear-gradient(135deg, #065f46, #059669); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 12px; font-weight: bold; font-size: 14px;">
              تحميل الشهادة المعتمدة (PDF)
            </a>
          </div>

          <div style="margin-top: 34px; padding-top: 18px; border-top: 1px solid #e2e8f0; text-align: left;">
            <p style="margin: 0; font-size: 15px; font-weight: 800; color: #0f172a;">المسؤول العلمي</p>
            <p style="margin: 4px 0 0; font-size: 16px; font-weight: 800; color: #065f46;">قصي العصيمي</p>
          </div>
        </div>

        <div style="background: #0f172a; padding: 14px 20px; text-align: center; color: #94a3b8; font-size: 11px;">
          الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب | جامعة إقليم سبأ
        </div>
      </div>
    </div>
    """
    pdf_path = certificate.pdf_file.path if (certificate.pdf_file and os.path.exists(certificate.pdf_file.path)) else None
    return _send_via_gmail_webhook(
        student.email,
        subject,
        html_body,
        attachment_path=pdf_path,
        attachment_name=f"{certificate.serial_number}.pdf",
    )


def register_notification_signals():
    from .models import Enrollment

    @receiver(pre_save, sender=Enrollment, dispatch_uid="saba_enrollment_pre_save")
    def _track_enrollment_status(sender, instance, **kwargs):
        if instance.pk:
            try:
                old = Enrollment.objects.get(pk=instance.pk)
                instance._old_status = old.status
            except Enrollment.DoesNotExist:
                instance._old_status = None
        else:
            instance._old_status = None

    @receiver(post_save, sender=Enrollment, dispatch_uid="saba_enrollment_post_save")
    def _on_enrollment_saved(sender, instance, created, **kwargs):
        if getattr(instance, "_skip_signal_notify", False):
            return
        old_status = getattr(instance, "_old_status", None)
        if instance.status == Enrollment.Status.APPROVED and (created or old_status != Enrollment.Status.APPROVED):
            notify_enrollment_approved(instance)
