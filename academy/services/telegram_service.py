import requests
from django.conf import settings


def send_telegram_message(chat_id: str, text: str):
    token = settings.TELEGRAM_BOT_TOKEN
    if not token or not chat_id:
        return False
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    try:
        requests.post(url, json={"chat_id": chat_id, "text": text, "parse_mode": "HTML"}, timeout=8)
        return True
    except Exception:
        return False


def send_telegram_document(chat_id: str, file_path: str, caption: str):
    token = settings.TELEGRAM_BOT_TOKEN
    if not token or not chat_id:
        return False
    url = f"https://api.telegram.org/bot{token}/sendDocument"
    try:
        with open(file_path, "rb") as doc:
            requests.post(
                url,
                data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
                files={"document": doc},
                timeout=15
            )
        return True
    except Exception:
        return False


def broadcast_announcement_to_channel(announcement):
    channel_id = settings.TELEGRAM_CHANNEL_ID
    if not channel_id:
        return False
    msg = (
        f"📢 <b>{announcement.title}</b>\n"
        f"🏷 التصنيف: {announcement.category}\n\n"
        f"{announcement.content}\n\n"
        f"🌐 الجمعية العلمية - كلية تكنولوجيا المعلومات وعلوم الحاسوب"
    )
    return send_telegram_message(channel_id, msg)