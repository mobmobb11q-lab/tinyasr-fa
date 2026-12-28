# TinyASR انگلیسی–فارسی آفلاین (PWA)

وب‌اپ سبک، موبایل‌پسند و **کاملاً آفلاین** برای تبدیل صوت به متن دوزبانهٔ **انگلیسی–فارسی (`en-fa.tzf.gz`)** با موتور رسمی `dkaraush/tinyasr` (WebAssembly).

## ویژگی‌ها
- فقط مدل **`en-fa.tzf.gz`** (~۲۸.۷ MB) + `silero_vad.onnx.gz` (~۱.۸۵ MB) + `tinypar.tpar.gz` (~۰.۶۸ MB) = **~۳۱.۳ MB** کلاً.
- پشتیبانی از هر دو زبان **فارسی (`fa`)** و **English (`en`)** درون همان یک مدل.
- دکمهٔ **«دانلود و ذخیره برای آفلاین»** با نوار پیشرفت واقعی (ذخیره در `Cache Storage` مرورگر).
- ضبط زنده از میکروفون + آپلود فایل صوتی/ویدیویی (`.mp3`, `.wav`, `.ogg`, `.m4a`, `.mp4`, ...).
- Service Worker با هدرهای `COOP/COEP/CORP` (برای چندتردی `SharedArrayBuffer`) + بازگشت خودکار به تک‌ترد در صورت نبود ایزولاسیون.
- آمادهٔ **Add to Home screen / Install app** روی کروم اندروید.

## میزبانی (Hosting)
تمام فایل‌های این پوشه استاتیک هستند (مجموع پوسته + WASM حدود ۳.۶ MB). فقط از طریق **HTTPS** (یا `localhost`) سرو کنید تا میکروفون و Service Worker فعال شوند:
- **GitHub Pages:** آپلود محتوای `tinyasr-fa/` در مخزن عمومی و فعال کردن Pages روی شاخهٔ `main`.
- **Cloudflare Pages / Workers Static Assets:** آپلود مستقیم پوشه (بدون نیاز به هیچ سرور یا API key).

## لایسنس
موتور و مدل‌ها تحت `GPL-3.0` (`LICENSE`) هستند.
- موتور: https://github.com/dkaraush/tinyasr
- مدل: https://huggingface.co/TelegramMessenger/TinyASR
