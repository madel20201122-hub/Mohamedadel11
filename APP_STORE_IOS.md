# دليل تحويل «صلاتي» إلى تطبيق iOS ورفعه على Apple App Store

تم تجهيز هذا المشروع ليكون متوافقاً مع **Capacitor** بحيث يمكنك تحويله إلى مشروع **Xcode** أصلي ورفعه على متجر **Apple App Store** أو تثبيته على آيفون 13 برو ماكس عبر **TestFlight**.

> **ملاحظة مهمة:** بناء ملف `.ipa` وتوقيع التطبيق ورفعه لمتجر App Store يتطلب جهاز **Mac** مثبتاً عليه **Xcode** وحساب **Apple Developer Program** (بتكلفة 99 دولاراً سنوياً).

---

## الملفات الجاهزة داخل المشروع

- `capacitor.config.json` — إعدادات التطبيق الأصلية (`appId`: `com.salati.prayer`، الاسم: `صلاتي`).
- `resources/icon.png` — أيقونة App Store بمقاس `1024×1024` بصيغة PNG وبدون شفافية (مطابقة لشروط Apple).
- `resources/splash.png` — شاشة البداية بمقاس `2732×2732` بخلفية ليلية داكنة `#0A1110`.
- أوامر جاهزة في `package.json`: `ios:add`، `ios:sync`، `ios:open`.

---

## خطوات التحويل والرفع من جهاز Mac

### 1. تصدير المشروع وتشغيله محلياً
صدّر المشروع إلى **GitHub** من داخل AI Studio، ثم افتح Terminal على جهاز Mac ونفّذ:

```bash
git clone <رابط-المستودع>
cd <مجلد-المشروع>
npm install
```

### 2. إنشاء مشروع Xcode للآيفون
```bash
npm run ios:add
```

*(لتوليد جميع مقاسات الأيقونات وشاشة البداية تلقائياً داخل Xcode)*:
```bash
npx @capacitor/assets generate --ios
```

ثم افتح المشروع داخل Xcode:
```bash
npm run ios:open
```

### 3. إضافة أذونات الآيفون في `ios/App/App/Info.plist`
أضف المفاتيح التالية داخل `<dict>` حتى يعمل تحديد الموقع وبوصلة القبلة دون رفض من مراجعة Apple:

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>يستخدم تطبيق صلاتي موقعك لحساب مواقيت الصلاة الدقيقة واتجاه القبلة في مدينتك.</string>
<key>NSMotionUsageDescription</key>
<string>يستخدم تطبيق صلاتي مستشعر الحركة لتشغيل بوصلة اتجاه القبلة بدقة.</string>
```

### 4. (اختياري ومُوصى به قبل الرفع) إشعارات الأذان في الخلفية
داخل تطبيقات iOS الأصلية، إشعارات الويب لا تعمل عند إغلاق التطبيق تماماً. للحصول على تنبيهات أذان حقيقية في الخلفية:
```bash
npm install @capacitor/local-notifications
npm run ios:sync
```
واربط جدولة إشعارات الصلوات الخمس من خلال إضافة `@capacitor/local-notifications`.

### 5. إعداد التوقيع والرفع إلى App Store Connect
1. في Xcode اضغط على مشروع **App** ← تبويب **Signing & Capabilities**.
2. فعّل **Automatically manage signing** واختر فريق حساب **Apple Developer** الخاص بك.
3. تأكد أن **Bundle Identifier** فريد (مثلاً `com.yourname.salati`).
4. غيّر الإصدار (**Version**) إلى `1.0.0` و(**Build**) إلى `1`.
5. اختر الجهاز المستهدف **Any iOS Device (arm64)** من الشريط العلوي.
6. من القائمة العلوية: **Product ← Archive**.
7. بعد اكتمال الأرشفة، اضغط **Distribute App ← App Store Connect ← Upload**.
8. افتح [App Store Connect](https://appstoreconnect.apple.com) ← أضف لقطات الشاشة (بمقاس iPhone 13 Pro Max / 6.7") والوصف وسياسة الخصوصية، ثم أرسله للمراجعة أو ثبّته فوراً عبر **TestFlight**.

---

## تحديث التطبيق لاحقاً
بعد أي تعديل على الكود:
```bash
npm run ios:sync
npm run ios:open
```
