import io
import os
import math
import qrcode
import arabic_reshaper
from bidi.algorithm import get_display
from django.conf import settings
from django.core.files.base import ContentFile
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont


def _register_royal_fonts():
    """تسجيل أرقى الخطوط العربية الملكية المتوفرة في النظام والمشروع"""
    fonts_dir = os.path.join(settings.BASE_DIR, "academy", "fonts")
    font_candidates = [
        ("RoyalArabicBold", os.path.join(fonts_dir, "tradbdo.ttf")),
        ("RoyalArabicReg", os.path.join(fonts_dir, "trado.ttf")),
        ("RoyalArabicBold", "C:/Windows/Fonts/tradbdo.ttf"),
        ("RoyalArabicReg", "C:/Windows/Fonts/trado.ttf"),
        ("RoyalArabicBold", "C:/Windows/Fonts/andlso.ttf"),
        ("RoyalArabicBold", "C:/Windows/Fonts/arialbd.ttf"),
        ("RoyalArabicReg", "C:/Windows/Fonts/arial.ttf"),
    ]
    registered = set(pdfmetrics.getRegisteredFontNames())
    for name, path in font_candidates:
        if name not in registered and os.path.exists(path):
            try:
                pdfmetrics.registerFont(TTFont(name, path))
                registered.add(name)
            except Exception:
                pass
    reg = "RoyalArabicReg" if "RoyalArabicReg" in registered else "Helvetica"
    bold = "RoyalArabicBold" if "RoyalArabicBold" in registered else "Helvetica-Bold"
    return reg, bold


def ar(text):
    """معالجة وتشكيل النصوص العربية بدقة"""
    if not text:
        return ""
    return get_display(arabic_reshaper.reshape(str(text)))


def _get_exact_logos():
    """جلب المسارات الدقيقة لشعار الجامعة وشعار الجمعية العلمية والختم"""
    img_dir = os.path.join(settings.BASE_DIR, "frontend", "public", "images")

    uni_candidates = [
        os.path.join(img_dir, "شعار جامعة إقليم سبأ بالدرع الذهبي.png"),
        os.path.join(img_dir, "university_logo.jpg"),
    ]
    soc_candidates = [
        os.path.join(img_dir, "society_logo.png"),
        os.path.join(img_dir, "logo_cys1.png"),
    ]
    stamp_candidates = [
        os.path.join(img_dir, "society_stamp.png"),
        os.path.join(img_dir, "stamp.png"),
    ]

    uni_path = next((p for p in uni_candidates if os.path.exists(p)), None)
    soc_path = next((p for p in soc_candidates if os.path.exists(p)), None)
    stamp_path = next((p for p in stamp_candidates if os.path.exists(p)), None)
    return uni_path, soc_path, stamp_path


def _draw_oxford_guilloche_border(c, width, height):
    """رسم إطار أكسفورد الملكي المزخرف بزوايا ذهبية ونقوش هندسية"""
    c.setFillColor(colors.HexColor("#FAF8F2"))
    c.rect(0, 0, width, height, fill=1, stroke=0)

    c.setStrokeColor(colors.HexColor("#071327"))
    c.setLineWidth(16)
    c.rect(18, 18, width - 36, height - 36, fill=0, stroke=1)

    c.setStrokeColor(colors.HexColor("#C59B27"))
    c.setLineWidth(3)
    c.rect(28, 28, width - 56, height - 56, fill=0, stroke=1)

    c.setStrokeColor(colors.HexColor("#D4AF37"))
    c.setLineWidth(0.7)
    c.rect(34, 34, width - 68, height - 68, fill=0, stroke=1)
    c.rect(38, 38, width - 76, height - 76, fill=0, stroke=1)

    step = 18
    for x in range(48, int(width - 48), step):
        c.circle(x, 36, 4.5, stroke=1, fill=0)
        c.circle(x, height - 36, 4.5, stroke=1, fill=0)
    for y in range(48, int(height - 48), step):
        c.circle(36, y, 4.5, stroke=1, fill=0)
        c.circle(width - 36, y, 4.5, stroke=1, fill=0)

    corners = [
        (36, 36),
        (width - 36, 36),
        (36, height - 36),
        (width - 36, height - 36),
    ]
    for cx, cy in corners:
        c.setFillColor(colors.HexColor("#071327"))
        c.setStrokeColor(colors.HexColor("#C59B27"))
        c.setLineWidth(2)
        c.circle(cx, cy, 18, stroke=1, fill=1)
        c.setFillColor(colors.HexColor("#D4AF37"))
        c.circle(cx, cy, 8, stroke=0, fill=1)


def _draw_royal_seal(c, cx, cy, bold_font, stamp_path=None):
    """رسم وسام الختم الذهبي الفاخر (أو وضع صورة الختم الرسمي عند توفرها)"""
    if stamp_path and os.path.exists(stamp_path):
        c.drawImage(ImageReader(stamp_path), cx - 52, cy - 52, width=104, height=104, mask="auto", preserveAspectRatio=True)
        return

    c.saveState()
    points = 36
    outer_r = 40
    inner_r = 35
    p = c.beginPath()
    for i in range(points * 2):
        angle = (math.pi * i) / points
        r = outer_r if i % 2 == 0 else inner_r
        px = cx + r * math.cos(angle)
        py = cy + r * math.sin(angle)
        if i == 0:
            p.moveTo(px, py)
        else:
            p.lineTo(px, py)
    p.close()
    c.setFillColor(colors.HexColor("#C59B27"))
    c.setStrokeColor(colors.HexColor("#926F14"))
    c.setLineWidth(1.2)
    c.drawPath(p, fill=1, stroke=1)

    c.setFillColor(colors.HexColor("#071327"))
    c.setStrokeColor(colors.HexColor("#FDE68A"))
    c.setLineWidth(1.4)
    c.circle(cx, cy, 28, stroke=1, fill=1)
    c.circle(cx, cy, 24, stroke=1, fill=0)

    c.setFillColor(colors.HexColor("#FDE68A"))
    c.setFont(bold_font, 8)
    c.drawCentredString(cx, cy + 6, ar("الجمعية العلمية"))
    c.setFont("Helvetica-Bold", 6)
    c.drawCentredString(cx, cy - 2, "SCIENTIFIC SOCIETY")
    c.setFont(bold_font, 7)
    c.drawCentredString(cx, cy - 11, ar("معتمد رسمياً"))
    c.restoreState()


def generate_certificate_assets(certificate):
    """توليد شهادة PDF ملكية فاخرة بهيبة أكاديمية عالية (عربي + إنجليزي)"""
    reg_font, bold_font = _register_royal_fonts()
    uni_logo, soc_logo, stamp_path = _get_exact_logos()

    enrollment = certificate.enrollment
    student = enrollment.student
    course = enrollment.course

    verify_url = f"{settings.SITE_BASE_URL}/verify/{certificate.serial_number}"

    qr = qrcode.QRCode(version=1, box_size=10, border=1)
    qr.add_data(verify_url)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="#071327", back_color="#FAF8F2")

    qr_buffer = io.BytesIO()
    qr_img.save(qr_buffer, format="PNG")
    qr_buffer.seek(0)
    certificate.qr_image.save(f"{certificate.serial_number}.png", ContentFile(qr_buffer.getvalue()), save=False)

    pdf_buffer = io.BytesIO()
    width, height = landscape(A4)
    c = canvas.Canvas(pdf_buffer, pagesize=landscape(A4))

    _draw_oxford_guilloche_border(c, width, height)

    if uni_logo:
        c.drawImage(ImageReader(uni_logo), width - 148, height - 138, width=84, height=84, mask="auto", preserveAspectRatio=True)
    if soc_logo:
        c.drawImage(ImageReader(soc_logo), 64, height - 138, width=84, height=84, mask="auto", preserveAspectRatio=True)

    c.setFillColor(colors.HexColor("#071327"))
    c.setFont(bold_font, 18)
    c.drawCentredString(width / 2, height - 74, ar("الجمهورية اليمنية — جامعة إقليم سبأ"))

    c.setFont(bold_font, 15.5)
    c.setFillColor(colors.HexColor("#926F14"))
    c.drawCentredString(width / 2, height - 97, ar("كلية تكنولوجيا المعلومات وعلوم الحاسوب — الجمعية العلمية"))

    c.setFont("Times-Bold", 9.5)
    c.setFillColor(colors.HexColor("#475569"))
    c.drawCentredString(width / 2, height - 115, "SABA REGION UNIVERSITY  •  FACULTY OF IT & COMPUTER SCIENCE  •  SCIENTIFIC SOCIETY")

    c.setStrokeColor(colors.HexColor("#C59B27"))
    c.setLineWidth(1.5)
    c.line(165, height - 127, width - 165, height - 127)
    c.setFillColor(colors.HexColor("#071327"))
    c.circle(width / 2, height - 127, 3.5, stroke=0, fill=1)

    c.setFillColor(colors.HexColor("#071327"))
    c.setFont(bold_font, 33)
    c.drawCentredString(width / 2, height - 170, ar("شـهـادة اجـتـيـاز وتـقـديـر"))

    c.setFont("Times-BoldItalic", 13)
    c.setFillColor(colors.HexColor("#B45309"))
    c.drawCentredString(width / 2, height - 191, "ROYAL CERTIFICATE OF ACHIEVEMENT & EXCELLENCE")

    c.setFont(reg_font, 14.5)
    c.setFillColor(colors.HexColor("#1E293B"))
    c.drawCentredString(width / 2, height - 224, ar("تشهد الجمعية العلمية بكلية تكنولوجيا المعلومات وعلوم الحاسوب بأن الطالب / الطالبة:"))

    c.setFont(bold_font, 28)
    c.setFillColor(colors.HexColor("#0A1936"))
    c.drawCentredString(width / 2, height - 262, ar(student.full_name))

    c.setStrokeColor(colors.HexColor("#C59B27"))
    c.setLineWidth(1.4)
    c.line(210, height - 272, width - 210, height - 272)
    c.setLineWidth(0.5)
    c.line(235, height - 275, width - 235, height - 275)

    dept_ar = student.get_department_display()
    c.setFont(reg_font, 13)
    c.setFillColor(colors.HexColor("#334155"))
    info_line = f"الرقم الجامعي: {student.university_id}    |    التخصص: {dept_ar}    |    المستوى الدراسي: {student.academic_level}"
    c.drawCentredString(width / 2, height - 296, ar(info_line))

    c.setFont(reg_font, 14.5)
    c.setFillColor(colors.HexColor("#1E293B"))
    c.drawCentredString(width / 2, height - 326, ar("قد أتمّ بنجاح وكفاءة عالية جميع متطلبات البرنامج التدريبي التخصصي بعنوان:"))

    c.setFont(bold_font, 22.5)
    c.setFillColor(colors.HexColor("#071327"))
    c.drawCentredString(width / 2, height - 360, ar(f"« {course.title} »"))

    date_str = certificate.issued_at.strftime("%Y/%m/%d") if certificate.issued_at else "2026"
    c.setFont(reg_font, 12.5)
    c.setFillColor(colors.HexColor("#475569"))
    meta_line = f"مدرب الدورة: {course.instructor}      •      تاريخ المنح والاعتماد: {date_str}"
    c.drawCentredString(width / 2, height - 388, ar(meta_line))

    qr_buffer.seek(0)
    c.setStrokeColor(colors.HexColor("#C59B27"))
    c.setLineWidth(1.2)
    c.rect(56, 56, 80, 80, stroke=1, fill=0)
    c.drawImage(ImageReader(qr_buffer), 59, 59, width=74, height=74)
    c.setFont("Helvetica-Bold", 7.5)
    c.setFillColor(colors.HexColor("#071327"))
    c.drawString(56, 46, f"ID: {certificate.serial_number}")

    youth_x = 250
    c.setStrokeColor(colors.HexColor("#071327"))
    c.setLineWidth(1.1)
    c.line(youth_x - 80, 100, youth_x + 80, 100)
    c.setFont(bold_font, 13)
    c.setFillColor(colors.HexColor("#071327"))
    c.drawCentredString(youth_x, 82, ar("رائد الشباب"))
    c.setFont(reg_font, 10.5)
    c.setFillColor(colors.HexColor("#64748B"))
    c.drawCentredString(youth_x, 66, ar("كلية تكنولوجيا المعلومات وعلوم الحاسوب"))

    _draw_royal_seal(c, (width / 2) + 20, 96, bold_font, stamp_path)

    pres_x = width - 150
    c.setStrokeColor(colors.HexColor("#071327"))
    c.setLineWidth(1.1)
    c.line(pres_x - 85, 100, pres_x + 85, 100)
    c.setFont(bold_font, 13)
    c.setFillColor(colors.HexColor("#071327"))
    c.drawCentredString(pres_x, 82, ar("رئيس الجمعية العلمية"))
    c.setFont(reg_font, 10.5)
    c.setFillColor(colors.HexColor("#64748B"))
    c.drawCentredString(pres_x, 66, ar("كلية تكنولوجيا المعلومات وعلوم الحاسوب"))

    c.showPage()
    c.save()

    pdf_buffer.seek(0)
    certificate.pdf_file.save(f"{certificate.serial_number}.pdf", ContentFile(pdf_buffer.getvalue()), save=False)
    certificate.save()