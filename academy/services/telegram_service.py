import threading
import requests
from django.conf import settings


def send_telegram_message(chat_id: str, text: str):
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "")
    if not token or not chat_id:
        return False

    def _worker():
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        try:
            requests.post(url, json={"chat_id": chat_id, "text": text, "parse_mode": "HTML"}, timeout=6)
        except Exception as e:
            print(f"[Telegram Message Error]: {e}")

    threading.Thread(target=_worker, daemon=True).start()
    return True


def send_telegram_document(chat_id: str, file_path: str, caption: str):
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "")
    if not token or not chat_id or not file_path:
        return False

    def _worker():
        url = f"https://api.telegram.org/bot{token}/sendDocument"
        try:
            with open(file_path, "rb") as f:
                requests.post(
                    url,
                    data={"chat_id": chat_id, "caption": caption, "parse_mode": "HTML"},
                    files={"document": f},
                    timeout=15,
                )
        except Exception as e:
            print(f"[Telegram Document Error]: {e}")

    threading.Thread(target=_worker, daemon=True).start()
    return True


def broadcast_announcement_to_channel(title: str, content: str):
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "")
    channel_id = getattr(settings, "TELEGRAM_CHANNEL_ID", "")
    if not token or not channel_id:
        return False

    def _worker():
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        text = f"📢 <b>{title}</b>\n\n{content}"
        try:
            requests.post(url, json={"chat_id": channel_id, "text": text, "parse_mode": "HTML"}, timeout=6)
        except Exception as e:
            print(f"[Telegram Broadcast Error]: {e}")

    threading.Thread(target=_worker, daemon=True).start()
    return True