import os
import time
import requests
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from accounts.models import User

BOT_TOKEN = os.getenv('TELEGRAM_BOT_TOKEN', '8711701121:AAGDl_-JeDQh0DWjvLX861EgI3KCn6WuOvc')
API_URL = f'https://api.telegram.org/bot{BOT_TOKEN}'

def send_msg(chat_id, text):
    try:
        requests.post(f'{API_URL}/sendMessage', json={'chat_id': chat_id, 'text': text}, timeout=10)
    except Exception as e:
        print('Telegram send error:', e)

def run_bot():
    print('🤖 بوت الجمعية العلمية يعمل الآن وينتظر ربط حسابات الطلاب...')
    offset = 0
    while True:
        try:
            resp = requests.get(f'{API_URL}/getUpdates', params={'offset': offset, 'timeout': 30}, timeout=35).json()
            for update in resp.get('result', []):
                offset = update['update_id'] + 1
                msg = update.get('message')
                if not msg:
                    continue
                chat_id = str(msg['chat']['id'])
                text = msg.get('text', '').strip()

                if text.startswith('/start'):
                    parts = text.split()
                    if len(parts) > 1:
                        token = parts[1].strip()
                        user = User.objects.filter(telegram_link_token=token).first()
                        if user:
                            user.telegram_chat_id = chat_id
                            user.telegram_link_token = None
                            user.save(update_fields=['telegram_chat_id', 'telegram_link_token'])
                            send_msg(
                                chat_id,
                                f'✅ أهلاً بك يا {user.full_name}!\n'
                                f'تم ربط حسابك الجامعي ({user.university_id}) ببوت الجمعية العلمية - جامعة إقليم سبأ بنجاح.\n'
                                f'ستصلك هنا إشعارات القبول وشهادات الدورات بصيغة PDF تلقائياً.'
                            )
                        else:
                            send_msg(chat_id, '⚠️ رمز الربط غير صالح أو منتهي الصلاحية. اطلب رمزاً جديداً من حسابك في المنصة.')
                    else:
                        send_msg(
                            chat_id,
                            '👋 مرحباً بك في بوت الجمعية العلمية — كلية تكنولوجيا المعلومات وعلوم الحاسوب (جامعة إقليم سبأ).\n\n'
                            'لربط حسابك واستلام إشعارات القبول والشهادات:\n'
                            '1. ادخل إلى حسابك في المنصة.\n'
                            '2. اضغط على زر (ربط حسابي ببوت تيليجرام).\n'
                            '3. انسخ أمر التفعيل وأرسله هنا.'
                        )
        except Exception as e:
            print('Polling error:', e)
            time.sleep(3)

if __name__ == '__main__':
    run_bot()
