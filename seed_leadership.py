import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from accounts.models import LeadershipMember

members = [
    
    # أولاً: الهيئة العليا للجمعية العلمية بالكلية
    ("د. رمزي الجابري", "رائد الشباب بالكلية", "supreme", "all", 1),
    ("نصر الدين السعيدي", "رئيس الجمعية العلمية بالكلية", "supreme", "all", 2),
    ("محمد البحيري", "نائب رئيس الجمعية العلمية", "supreme", "all", 3),
    ("محمد أمين المليكي", "المسؤول العلمي", "supreme", "all", 4),
    ("قصي العصيمي", "المسؤول الإعلامي", "supreme", "all", 5),
    ("يونس أمين", "المسؤول المالي", "supreme", "all", 6),
    ("سليم", "المسؤول الاجتماعي", "supreme", "all", 7),
    ("محمد قاسم", "مسؤول الأنشطة الثقافية والرياضية", "supreme", "all", 8),

    # ثانياً: هيئة الجمعية العلمية في قسم الأمن السيبراني
    ("قصي العصيمي", "رئيس الجمعية العلمية بالقسم", "department", "cyber", 1),
    ("محمد العفيري", "المسؤول العلمي", "department", "cyber", 2),
    ("السقاف الخضر", "المسؤول الثقافي والرياضي والإعلامي", "department", "cyber", 3),
    ("محمود أبكر", "المسؤول المالي", "department", "cyber", 4),
    ("يوسف القطريفي", "المسؤول الاجتماعي", "department", "cyber", 5),
    ("نسيبة سرحان", "مسؤولة شؤون الطالبات", "department", "cyber", 6),
]

for name, role, lvl, dept, order in members:
    LeadershipMember.objects.get_or_create(
        full_name=name,
        role_title=role,
        level=lvl,
        department=dept,
        defaults={"display_order": order},
    )

print("✅ تم إدخال بيانات الهيئة العليا وقسم الأمن السيبراني بنجاح!")