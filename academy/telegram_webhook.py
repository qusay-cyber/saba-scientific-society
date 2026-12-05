import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from accounts.models import User
from .services.telegram_service import send_telegram_message


@csrf_exempt
def telegram_webhook(request):
    if request.method != "POST":
        return JsonResponse({"status": "ok"})
    try:
        data = json.loads(request.body.decode("utf-8"))
        message = data.get("message") or data.get("edited_message") or {}
        text = (message.get("text") or "").strip()
        chat = message.get("chat") or {}
        chat_id = str(chat.get("id") or "")

        if text.startswith("/start") and chat_id:
            parts = text.split(maxsplit=1)
            if len(parts) == 2:
                token = parts[1].strip()
                user = User.objects.filter(telegram_link_token=token).first()
                if user:
                    # فك ارتباط أي حساب سابق بنفس chat_id لتجنب خطأ unique
                    User.objects.filter(telegram_chat_id=chat_id).exclude(pk=user.pk).update(telegram_chat_id=None)
                    user.telegram_chat_id = chat_id
                    user.telegram_link_token = None
                    user.save(update_fields=["telegram_chat_id", "telegram_link_token"])
                    send_telegram_message(
                        chat_id,
                        f"✅ <b>تم ربط حسابك بنجاح!</b>\n\n"
                        f"مرحباً <b>{user.full_name}</b>، ستصلك هنا إشعارات القبول في الدورات وشهاداتك المعتمدة فور صدورها.\n"
                        f"<i>الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب</i>"
                    )
                else:
                    send_telegram_message(
                        chat_id,
                        "⚠️ رمز الربط غير صالح أو منتهي الصلاحية. يرجى العودة إلى المنصة والضغط على زر ربط تيليجرام مجدداً."
                    )
            else:
                send_telegram_message(
                    chat_id,
                    "👋 أهلاً بك في بوت <b>الجمعية العلمية — جامعة إقليم سبأ</b>.\n"
                    "لربط حسابك الجامعي، افتح ملفك الشخصي في المنصة واضغط على زر <b>ربط حسابي ببوت تيليجرام</b>."
                )
    except Exception as e:
        print(f"[Telegram Webhook Error]: {e}")

    return JsonResponse({"ok": True})