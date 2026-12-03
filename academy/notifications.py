import os
from django.conf import settings
from django.core.mail import EmailMessage, send_mail


def notify_enrollment_approved(enrollment):
    """إرسال إشعار قبول الطالب في الدورة (بدون شهادة)"""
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
    try:
        send_mail(subject, body, settings.DEFAULT_FROM_EMAIL, [student.email], fail_silently=False)
    except Exception as e:
        print(f"[Email Error - Approval]: {e}")


def notify_certificate_issued(certificate):
    """إرسال الشهادة الإلكترونية PDF مرفقة إلى البريد الإلكتروني للطالب فور إصدارها"""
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

    try:
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[student.email],
        )
        if certificate.pdf_file and os.path.exists(certificate.pdf_file.path):
            email.attach_file(certificate.pdf_file.path)
        email.send(fail_silently=False)
        print(f"[Email Success] Certificate PDF sent to {student.email}")
    except Exception as e:
        print(f"[Email Error - Certificate]: {e}")