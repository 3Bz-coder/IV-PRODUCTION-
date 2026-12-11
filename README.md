# IV PRODUCTION v3 — حزمة الترقية المعمارية والثيمات

## محتويات الحزمة
1. `themes.css`: نظام التصميم متعدد المحاور (الأوضاع + الأوقات + الفترات + الأشكال + الأنماط + الكثافة).
2. `theme-engine.js`: محرك التبديل التلقائي واليدوي للثيمات والفترات الموسمية.
3. `smart-store.js`: محرك التخزين الذكي (IndexedDB + Memory LRU + Delta Sync + ضغط WebP + تجميع الإحصائيات).
4. `sw.js`: Service Worker ذكي يوقف إعادة تحميل الـ 2.9MB في كل زيارة.
5. `firebase.json` / `firestore.rules` / `storage.rules`: إعدادات CDN وقواعد الأمان.
6. `migrate-to-v3.js`: أداة النسخ الاحتياطي والترحيل الآمن بدون حذف البيانات القديمة.

## خطوات الدمج السريعة
1. أضف `<link rel="stylesheet" href="themes.css"/>` في `<head>` داخل `app.html`.
2. أضف `<script src="theme-engine.js"></script>` و `<script src="smart-store.js"></script>` قبل إغلاق `</body>`.
3. استبدل كود إلغاء الـ Service Worker في `<head>` بتسجيل `navigator.serviceWorker.register('./sw.js')`.
4. نفّذ `ivRunSafeMigration(cloudDb)` من لوحة الأدمن لأخذ نسخة احتياطية كاملة وترحيل المسارات إلى `tracks_v3`.
