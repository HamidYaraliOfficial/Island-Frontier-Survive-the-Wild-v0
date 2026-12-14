=====================================================================
مرز بقا — Island Frontier: Survive the Wild   (نسخهٔ 1.0.0)
سازنده: حمید یارعلی (Hamid Yarali)   •   com.hamidyarali.islandfrontier
=====================================================================

وضعیت صادقانه (لطفاً اول این بخش را بخوان)
-------------------------------------------
* بازی نوشته و در مرورگر شبیه‌سازِ گوشی تست شده (۵۵ تست خودکار، همه موفق).
* APK ساخته شد، ولی نه با ابزار رسمی اندروید: محیط من اینترنت، Android SDK، Gradle و d8 نداشت. به‌جایش خودم با کد
  (Source/scripts/build_apk.py) فایل‌های classes.dex، AndroidManifest باینری، resources.arsc، zip هم‌تراز و امضای v1+v2
  را ساختم. ساختار آن‌ها را با یک راستی‌آزمای مستقل و با jarsigner بررسی کرده‌ام (APK/BUILD_VERIFICATION.txt)،
  اما هیچ APK ای روی گوشی یا شبیه‌ساز اندروید نصب/اجرا نشده است. اگر نصب نشد یا بسته شد، نسخهٔ plain را امتحان
  کن و خطا را بفرست؛ برای انتشار نهایی در کافه‌بازار پیشنهاد می‌کنم یک بار هم با GitHub Actions/Android Studio بسازی.
* پروژهٔ Gradle (Source/android) هم هست ولی کامپایل نشده (ابزارش را نداشتم).
* روی گوشی واقعی تست نشده: عملکرد (FPS)، صدا و لمس فقط در شبیه‌سازی بررسی شده‌اند.
* موتور Godot استفاده نشد؛ طبق قالب خودت بازی به‌صورت وب (WebGL) در پوستهٔ WebView ساخته شد. بخش‌های پرامپت اصلی
  که پیاده نشدند در Docs/README.fa.md و Docs/TEST_REPORT.md فهرست شده‌اند (کشاورزی، ماهیگیری، غار، اهلی‌کردن
  حیوانات؛ ۱۶ مأموریت از ۴۰؛ جزیره حدود ۲۳۰ متر عرض، نه ۱.۵ کیلومتر).

محتوای پوشه
-----------
APK/          دو فایل APK امضاشده (اصلی + plain) + گواهی + گزارش راستی‌آزمایی + README_APK.txt
Keystore/     کلید ریلیز + KEYSTORE_INFO.txt (محرمانه! گم نکن، منتشر نکن)
Source/       پروژهٔ کامل: src/ (کد بازی) www/ (بازی ساخته‌شده) android/ (پروژهٔ Gradle) scripts/ tests/ .github/
Logo/         لوگوی کرهٔ زمین + آیکون 512 + گرافیک معرفی 1024x500 + لوگوی عریض
Screenshots/  ۱۲ تصویر ۱۶۰۰×۹۰۰ فارسی و ۱۲ تصویر انگلیسی (رندر واقعی از خود بازی، نه عکس از گوشی)
Store/        متن‌های کافه‌بازار: نام فارسی/انگلیسی، توضیح کوتاه، توضیح کامل، یادداشت بررسی‌کننده، حریم خصوصی
Docs/         README (EN/FA)، گزارش تست، تغییرات، مجوز

ساخت دوبارهٔ APK (اگر خواستی با ابزار رسمی)
----------------
۱) GitHub Actions (ساده‌ترین):
   - یک مخزن بساز و «محتویات» پوشهٔ Source را در ریشهٔ آن بگذار (package.json باید در ریشه باشد).
   - Settings ← Secrets and variables ← Actions: چهار Secret را از Keystore/KEYSTORE_INFO.txt بساز
     (ANDROID_KEYSTORE_BASE64 = محتوای keystore.b64.txt و ...).
   - Actions ← "Android release (signed)" ← Run workflow. خروجی: APK + AAB + cert.txt.
     ورک‌فلو اگر Secret نباشد یا گواهی «Android Debug» دیده شود یا v2 نباشد، شکست می‌خورد.
۲) Android Studio / خط فرمان:
   - نیاز: Node 18+، JDK 17، Android SDK 34، Gradle 8.9.
   - cd Source && npm install && npm run build
   - android/keystore.properties.example را به keystore.properties تبدیل و پر کن
   - cd android && gradle assembleRelease      (Studio: پوشهٔ android را باز کن)
   - بررسی: scripts/verify-apk.sh <apk>
   - بدون کلید، بیلد ریلیز عمداً رد می‌شود (برگشت به کلید دیباگ ممنوع است؛ کافه‌بازار آن را رد می‌کند).
۳) آزمایش سریع بدون اندروید: cd Source/www && python3 -m http.server 8000  و باز کردن
   http://localhost:8000 در Chrome (کیبورد: WASD، ماوس برای دوربین، E تعامل، F حمله).
(مسیر آفلاین apktool از قالب قبلی‌ات اینجا نیست، چون پوستهٔ دیکدشدهٔ پروژهٔ «تاج آهنین» ضمیمه نشده بود.)

درباره کلید
-----------
کلید در محیط ابری ساخته شد. اگر می‌خواهی فقط روی کامپیوتر خودت وجود داشته باشد، قبل از اولین انتشار
Source/scripts/make-keystore.sh را اجرا کن و آن را جایگزین کن. هر آپدیت بعدی باید با همین کلید امضا شود.

قدم بعدی
--------
APK را روی یک گوشی واقعی نصب کن. اگر روی صفحهٔ بارگذاری ماند، صفحهٔ وضعیت (boot) بعد از ۱۲ ثانیه
مرحله، خطا، نسخهٔ WebView و WebGL را نشان می‌دهد؛ از آن اسکرین‌شات بفرست.

----------------------------------------------------------------------
EN (short): The game is tested in an emulated-phone browser (55/55 automated tests pass). Two signed APKs are in APK/, but they were produced by a hand-written packager
(no internet/Android SDK/Gradle in my sandbox), verified only by my own parsers + jarsigner, and NEVER installed on a device. For an official-toolchain build use GitHub Actions (secrets in Keystore/KEYSTORE_INFO.txt) or Android Studio.
Not tested on a real Android device. See Docs/README.md and Docs/TEST_REPORT.md for exactly what is and is not implemented.
