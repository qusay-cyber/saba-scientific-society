import os
import threading
from django.conf import settings
from django.core.mail import EmailMessage, get_connection


def _send_email_background(subject, body, to_email, attachment_path=None):
    """تشغيل إرسال البريد في خيط خلفي مستقل بمؤقت قصير لمنع تعليق السيرفر"""
    def _worker():
        try:
            connection = get_connection(timeout=5)
            email = EmailMessage(
                subject=subject,
                body=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[to_email],
                connection=connection,
            )
            if attachment_path and os.path.exists(attachment_path):
                email.attach_file(attachment_path)
            email.send(fail_silently=True)
            print(f"[Email Background] Processed for {to_email}")
        except Exception as e:
            print(f"[Email Background Error]: {e}")

    threading.Thread(target=_worker, daemon=True).start()


def notify_enrollment_approved(enrollment):
    """إرسال إشعار قبول الطالب في الدورة في الخلفية دون تأخير الاستجابة"""
    student = enrollment.student
    if not student.email:
        return

    subject = f"تم قبول طلب تسجيلك في دورة: {enrollment.course.title} — الجمعية العلمية"
    body = (
        f"مرحباً {student.full_name}،\n\n"
        f"يسرّ الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب — جامعة إقليم سبأ "
        f"إبلاغك بقبول طلب تسجيلك في الدورة التدريبية:\n"
        f"• الدورة: {enrollment.course.title}\n"
        f"• المدرب: {enrollment.course.instructor}\n"
        f"• المكان: {enrollment.course.location}\n\n"
        f"ملاحظة: سيتم إصدار الشهادة الإلكترونية المعتمدة وإرسالها إلى بريدك الإلكتروني فور إتمامك متطلبات الدورة بنجاح.\n\n"
        f"مع أطيب التحيات،\n"
        f"الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب"
    )
    _send_email_background(subject, body, student.email)


def notify_certificate_issued(certificate):
    """إرسال الشهادة الإلكترونية PDF مرفقة إلى البريد الإلكتروني للطالب في الخلفية"""
    enrollment = certificate.enrollment
    student = enrollment.student
    if not student.email:
        return

    subject = f"شهادة إتمام دورة: {enrollment.course.title} ({certificate.serial_number})"
    body = (
        f"تهانينا {student.full_name}،\n\n"
        f"تتقدم الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب — جامعة إقليم سبأ "
        f"بأحر التهاني بمناسبة إتمامك بنجاح متطلبات الدورة التدريبية:\n"
        f"• اسم الدورة: {enrollment.course.title}\n"
        f"• الرقم التسلسلي للشهادة: {certificate.serial_number}\n\n"
        f"تجد مرفقاً طي هذه الرسالة نسختك الرسمية المعتمدة من الشهادة بصيغة PDF، "
        f"ويمكن لأي جهة التحقق الفوري من صحتها عبر بوابة التحقق الإلكتروني باستخدام الرقم التسلسلي أعلاه.\n\n"
        f"مع تمنياتنا لك بدوام التوفيق والتميز،\n"
        f"الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب"
    )
    pdf_path = certificate.pdf_file.path if (certificate.pdf_file and os.path.exists(certificate.pdf_file.path)) else None
    _send_email_background(subject, body, student.email, attachment_path=pdf_path)
