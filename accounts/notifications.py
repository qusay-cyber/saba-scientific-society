import os
import threading
import requests
from django.core.mail import EmailMessage
from django.conf import settings

def _send_email_thread(subject, body, to_email, attachment_path=None):
    try:
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[to_email],
        )
        if attachment_path and os.path.exists(attachment_path):
            email.attach_file(attachment_path)
        email.send(fail_silently=False)
        print(f"✅ تم إرسال البريد بنجاح إلى: {to_email}")
    except Exception as e:
        print(f"⚠️ فشل إرسال البريد إلى {to_email}: {e}")

def _send_telegram_thread(chat_id, text, pdf_path=None):
    token = os.getenv('TELEGRAM_BOT_TOKEN')
    if not token or not chat_id:
        return
    try:
        requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": text},
            timeout=10,
        )
        if pdf_path and os.path.exists(pdf_path):
            with open(pdf_path, "rb") as f:
                requests.post(
                    f"https://api.telegram.org/bot{token}/sendDocument",
                    data={"chat_id": chat_id, "caption": "🎓 شهادتك المعتمدة بصيغة PDF"},
                    files={"document": f},
                    timeout=20,
                )
    except Exception as e:
        print(f"⚠️ خطأ في إرسال إشعار تيليجرام: {e}")

def notify_enrollment_approved(enrollment):
    student = enrollment.student
    course = enrollment.course

    subject = f"تم قبولك في دورة: {course.title} | الجمعية العلمية - جامعة إقليم سبأ"
    body = (
        f"السلام عليكم ورحمة الله وبركاته،\n\n"
        f"الطالب/ة العزيز/ة: {student.full_name} (الرقم الجامعي: {student.university_id})\n\n"
        f"يسرّ الجمعية العلمية في كلية تكنولوجيا المعلومات وعلوم الحاسوب بجامعة إقليم سبأ إبلاغكم بـ **قبول تسجيلكم** في:\n"
        f"📌 الدورة التدريبية: {course.title}\n"
        f"👤 المدرب: {course.instructor}\n"
        f"📍 المكان: {course.location}\n"
        f"📅 تاريخ البداية: {course.start_date.strftime('%Y-%m-%d %H:%M')}\n\n"
        f"نرجو الالتزام بالحضور في الموعد المحدد، متمنين لكم كل التوفيق والتميز.\n\n"
        f"مع تحيات،\n"
        f"الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب\n"
        f"جامعة إقليم سبأ - مأرب"
    )

    if student.email:
        threading.Thread(
            target=_send_email_thread, args=(subject, body, student.email)
        ).start()

    if getattr(student, 'telegram_chat_id', None):
        threading.Thread(
            target=_send_telegram_thread, args=(student.telegram_chat_id, body)
        ).start()

def notify_certificate_issued(certificate):
    enrollment = certificate.enrollment
    student = enrollment.student
    course = enrollment.course
    pdf_path = certificate.pdf_file.path if certificate.pdf_file else None

    subject = f"شهادة إتمام دورة: {course.title} | الجمعية العلمية - جامعة إقليم سبأ"
    body = (
        f"السلام عليكم ورحمة الله وبركاته،\n\n"
        f"تتقدم الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب - جامعة إقليم سبأ بأحر التهاني للطالب/ة:\n"
        f"🎓 {student.full_name}\n\n"
        f"بمناسبة إتمام متطلبات دورة ({course.title}) بنجاح.\n"
        f"تجدون مرفقاً بهذه الرسالة نسخة إلكترونية رسمية من شهادتكم بصيغة PDF مزودة برمز التحقق الرقمي (QR).\n\n"
        f"🔢 الرقم التسلسلي للشهادة: {certificate.serial_number}\n\n"
        f"مع تمنياتنا لكم بدوام التفوق والإبداع،\n"
        f"الجمعية العلمية — جامعة إقليم سبأ"
    )

    if student.email:
        threading.Thread(
            target=_send_email_thread, args=(subject, body, student.email, pdf_path)
        ).start()

    if getattr(student, 'telegram_chat_id', None):
        threading.Thread(
            target=_send_telegram_thread, args=(student.telegram_chat_id, body, pdf_path)
        ).start()