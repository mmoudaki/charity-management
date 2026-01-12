give README.md code
نظام إدارة التبرعات المغربي 🕌
https://img.shields.io/badge/version-1.0.0-green
https://img.shields.io/badge/docker-ready-blue
https://img.shields.io/badge/mysql-8.0-orange
https://img.shields.io/badge/node.js-18.x-green
https://img.shields.io/badge/license-MIT-yellow
https://img.shields.io/badge/language-Arabic_Moroccan-red

نظام متكامل لإدارة التبرعات الخيرية في المغرب مع دعم كامل للجوال وتتبع التبرعات الشهرية.

📋 جدول المحتويات
✨ المميزات الرئيسية

📁 هيكل المشروع

⚙️ المتطلبات المسبقة

🚀 التثبيت السريع

▶️ التشغيل

🏗️ الهيكل الفني

🎨 واجهة المستخدم

🔧 واجهة برمجة التطبيقات

🗄️ قاعدة البيانات

💾 النسخ الاحتياطي

🤝 المساهمة

📄 الترخيص

✨ المميزات الرئيسية
📱 تصميم متجاوب للجوال
واجهة مستخدم متكاملة تعمل على جميع أحجام الشاشات

إجراءات سريعة للجوال (Floating Action Button)

تصفح سلس وسريع

دعم اللمس والحركات

💰 إدارة التبرعات الشهرية
تتبع تلقائي للتبرعات الشهرية

إشعارات بالتبرعات المتأخرة

معالجة دفعات شهرية تلقائية

تقارير شهرية مفصلة

تحديث تلقائي لحالة المتبرعين

👥 إدارة شاملة
المتبرعين: إضافة، تعديل، حذف، بحث، فلترة

المحتاجين: إدارة الحالات، تحديد الأولويات، تتبع المساعدات

التبرعات: تسجيل يدوي وتلقائي، أنواع متعددة، حالات مختلفة

المديرين: نظام صلاحيات متعدد المستويات

الاقتراحات: نظام لاقتراح الحالات من المتبرعين

📊 لوحة تحكم متقدمة
إحصائيات حية وتحديث تلقائي

رسوم بيانية تفاعلية (Chart.js)

فلاتر متقدمة حسب التاريخ والفترة

إشعارات وتنبيهات فورية

تقارير قابلة للتصدير

🔒 نظام أمان متكامل
مصادقة باستخدام JWT

تشفير كلمات المرور (bcrypt)

صلاحيات حسب الدور (Super Admin / Admin)

حماية من الهجمات الشائعة

جلسات آمنة

🐳 بيئة تشغيل Docker
تكوين كامل مع Docker Compose

MySQL مع بيانات أولية

Nginx مع إعدادات متقدمة

phpMyAdmin لإدارة قاعدة البيانات

سهولة النشر والصيانة

📁 هيكل المشروع
text
moroccan-donation-system/
├── 📁 backend/                    # خادم API
│   ├── 📁 models/                # نماذج البيانات
│   │   ├── donor.js
│   │   ├── donation.js
│   │   ├── patient.js
│   │   └── admin.js
│   ├── 📁 routes/                # مسارات API
│   │   ├── donors.js
│   │   ├── donations.js
│   │   ├── patients.js
│   │   ├── admins.js
│   │   └── reports.js
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js                 # الخادم الرئيسي
│   └── db.js                     # اتصال قاعدة البيانات
├── 📁 frontend/                  # واجهة المستخدم
│   ├── 📁 css/
│   │   └── style.css            # التصميم الرئيسي
│   ├── 📁 js/
│   │   ├── app.js               # التطبيق الرئيسي
│   │   ├── dashboard.js         # لوحة التحكم
│   │   ├── donors.js            # إدارة المتبرعين
│   │   ├── donations.js         # إدارة التبرعات
│   │   ├── patients.js          # إدارة المحتاجين
│   │   └── utils.js             # دوال مساعدة
│   ├── Dockerfile
│   └── index.html               # الصفحة الرئيسية
├── 📁 database/
│   └── init.sql                 # تهيئة قاعدة البيانات
├── 📁 docker/
│   └── 📁 nginx/
│       └── nginx.conf           # إعدادات Nginx
├── docker-compose.yml           # تكوين Docker
└── README.md                    # هذا الملف
⚙️ المتطلبات المسبقة
قبل البدء، تأكد من توفر التالي:

Docker الإصدار 20.10 أو أحدث

Docker Compose الإصدار 2.0 أو أحدث

Git للإصدارات الحديثة

4GB RAM على الأقل

10GB مساحة تخزين حرة

التحقق من التثبيت
bash
# التحقق من Docker
docker --version

# التحقق من Docker Compose
docker-compose --version

# التحقق من Git
git --version
🚀 التثبيت السريع
1. استنساخ المشروع
bash
git clone https://gitlab.com/your-username/moroccan-donation-system.git
cd moroccan-donation-system
2. تهيئة ملفات البيئة
bash
# نسخ ملفات البيئة النموذجية
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# تعديل ملفات البيئة حسب الحاجة
nano backend/.env
3. بناء وتشغيل الحاويات
bash
# بناء وتشغيل جميع الخدمات
docker-compose up --build -d

# مراقبة حالة الخدمات
docker-compose ps

# عرض السجلات
docker-compose logs -f
▶️ التشغيل
الوصول إلى التطبيق
بعد التشغيل الناجح، يمكنك الوصول إلى التطبيقات من:

الخدمة	الرابط	الوصف
التطبيق الرئيسي	http://localhost	واجهة المستخدم الرئيسية
واجهة API	http://localhost:3000/api	واجهة برمجة التطبيقات
phpMyAdmin	http://localhost:8080	إدارة قاعدة البيانات
MySQL	localhost:3306	قاعدة البيانات مباشرة
بيانات الاعتماد الافتراضية
تسجيل الدخول للتطبيق:

البريد الإلكتروني: admin@donation.ma

كلمة المرور: admin123

phpMyAdmin:

المستخدم: root

كلمة المرور: rootpassword

المستخدم: donation_user

كلمة المرور: donation_pass

🏗️ الهيكل الفني
Backend (Node.js + Express)
text
src/
├── models/          # نماذج البيانات
├── routes/          # مسارات API
├── middleware/      # وسائط المصادقة والتحقق
├── controllers/     # وحدة التحكم
├── services/        # منطق الأعمال
├── utils/           # دوال مساعدة
└── config/          # إعدادات التطبيق
Frontend (HTML/CSS/JavaScript)
text
frontend/
├── css/             # الأنماط
├── js/              # الملفات البرمجية
├── assets/          # الصور والموارد
└── templates/       # القوالب
Database (MySQL 8.0)
text
Tables:
├── admins              # المديرين
├── donors              # المتبرعين
├── patients            # المحتاجين
├── donations           # التبرعات
├── monthly_donation_logs # سجل التبرعات الشهرية
├── patient_suggestions # اقتراحات الحالات
├── activity_logs       # سجل الأنشطة
├── settings            # إعدادات النظام
└── backups             # النسخ الاحتياطي
🎨 واجهة المستخدم
الصفحات الرئيسية
لوحة التحكم - إحصائيات عامة ورسوم بيانية

المتبرعين - إدارة كاملة للمتبرعين

التبرعات - تسجيل ومتابعة التبرعات

المحتاجين - إدارة حالات المحتاجين

التقارير - تقارير إحصائية ومالية

الاقتراحات - نظام اقتراح الحالات

الإعدادات - إعدادات النظام

المميزات التفاعلية
✅ بحث سريع في جميع الجداول

✅ فلاتر متقدمة حسب التاريخ والحالة

✅ إشعارات فورية للمستخدم

✅ تصدير البيانات بصيغة CSV/JSON

✅ تحميل تلقائي للبيانات

✅ تصميم متجاوب لجميع الأجهزة

🔧 واجهة برمجة التطبيقات
نقاط النهاية الرئيسية
المصادقة
text
POST   /api/login               # تسجيل الدخول
POST   /api/logout              # تسجيل الخروج
GET    /api/auth/verify         # التحقق من الصلاحية
المتبرعين
text
GET    /api/donors              # الحصول على جميع المتبرعين
GET    /api/donors/:id          # الحصول على متبرع محدد
POST   /api/donors              # إضافة متبرع جديد
PUT    /api/donors/:id          # تحديث متبرع
DELETE /api/donors/:id          # حذف متبرع
GET    /api/donors/:id/donations # تبرعات المتبرع
التبرعات
text
GET    /api/donations           # جميع التبرعات
POST   /api/donations           # إضافة تبرع جديد
POST   /api/donations/process-monthly # معالجة التبرعات الشهرية
PATCH  /api/donations/:id/status # تحديث حالة التبرع
المحتاجين
text
GET    /api/patients            # جميع المحتاجين
POST   /api/patients            # إضافة محتاج جديد
PUT    /api/patients/:id        # تحديث محتاج
PATCH  /api/patients/:id/status # تحديث حالة المحتاج
التقارير
text
GET    /api/reports/summary     # تقرير إحصائي شامل
GET    /api/reports/monthly     # تقرير التبرعات الشهرية
GET    /api/reports/financial   # تقرير مالي
GET    /api/reports/export/:type # تصدير البيانات
مثال للاستخدام
javascript
// تسجيل الدخول
const response = await fetch('http://localhost:3000/api/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'admin@donation.ma',
    password: 'admin123'
  })
});

const data = await response.json();
const token = data.token;

// الحصول على المتبرعين
const donorsResponse = await fetch('http://localhost:3000/api/donors', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const donors = await donorsResponse.json();
🗄️ قاعدة البيانات
مخطط قاعدة البيانات
erDiagram
    admins ||--o{ donations : manages
    admins ||--o{ patients : assigns
    donors ||--o{ donations : makes
    donors ||--o{ patient_suggestions : suggests
    patients ||--o{ donations : receives
    donations }|--|| monthly_donation_logs : records
    
    admins {
        int id PK
        string full_name
        string email
        string password
        string phone
        enum role
        enum status
        datetime created_at
    }
    
    donors {
        int id PK
        string full_name
        string email
        string phone
        string city
        enum donor_type
        decimal monthly_donation
        enum donation_status
        decimal total_donations
        date last_donation_date
        date next_donation_date
        enum status
    }
    
    patients {
        int id PK
        string full_name
        int age
        string city
        string phone
        int family_members
        decimal monthly_income
        text situation
        enum priority_level
        enum status
        decimal total_received
        int suggested_by FK
        int assigned_admin_id FK
    }
    
    donations {
        int id PK
        int donor_id FK
        int patient_id FK
        int admin_id FK
        decimal amount
        enum donation_type
        date donation_date
        string month_year
        enum payment_status
        string receipt_number
        boolean is_monthly
        boolean is_manual
    }
الاستعلامات المهمة
sql
-- الحصول على المتبرعين المتأخرين
SELECT 
    d.*,
    DATEDIFF(CURDATE(), COALESCE(last_donation_date, created_at)) as days_overdue
FROM donors d
WHERE donation_status = 'active' 
AND monthly_donation > 0
AND (next_donation_date IS NULL OR next_donation_date < CURDATE())
ORDER BY days_overdue DESC;

-- إحصائيات التبرعات الشهرية
SELECT 
    month_year,
    COUNT(*) as total_donations,
    SUM(amount) as total_amount,
    COUNT(DISTINCT donor_id) as unique_donors
FROM donations
WHERE month_year >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 6 MONTH), '%Y-%m')
GROUP BY month_year
ORDER BY month_year DESC;

-- الحالات العاجلة
SELECT 
    p.*,
    d.full_name as suggested_by_name
FROM patients p
LEFT JOIN donors d ON p.suggested_by = d.id
WHERE p.priority_level = 'urgent'
AND p.status IN ('pending', 'active')
ORDER BY p.created_at DESC;
💾 النسخ الاحتياطي
النسخ الاحتياطي التلقائي
bash
# نسخ احتياطي لقاعدة البيانات
docker-compose exec mysql mysqldump -u root -prootpassword donation_db > backup_$(date +%Y%m%d_%H%M%S).sql

# استعادة النسخة الاحتياطية
docker-compose exec -T mysql mysql -u root -prootpassword donation_db < backup.sql
سكريبت النسخ الاحتياطي الآلي
bash
#!/bin/bash
# backup.sh

BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/donation_db_$DATE.sql"

# إنشاء مجلد النسخ الاحتياطي
mkdir -p $BACKUP_DIR

# إنشاء نسخة احتياطية
docker-compose exec mysql mysqldump -u root -prootpassword donation_db > $BACKUP_FILE

# ضغط النسخة الاحتياطية
gzip $BACKUP_FILE

# حذف النسخ القديمة (احتفظ بآخر 7 أيام)
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "✅ تم إنشاء نسخة احتياطية: $BACKUP_FILE.gz"
🤝 المساهمة
نرحب بمساهماتكم لتحسين النظام!

كيفية المساهمة
فورك (Fork) المشروع

إنشاء فرع للميزة الجديدة

bash
git checkout -b feature/amazing-feature
إجراء التغييرات وكتابة الاختبارات

رفع التغييرات إلى الفرع

bash
git commit -m 'Add amazing feature'
git push origin feature/amazing-feature
فتح طلب دمج (Pull Request)

دليل التطوير
bash
# تشغيل بيئة التطوير
docker-compose -f docker-compose.dev.yml up

# تشغيل الاختبارات
docker-compose exec backend npm test

# فحص الكود
docker-compose exec backend npm run lint

# تحديث التبعيات
docker-compose exec backend npm update
المبادئ التوجيهية
اتبع نمط الترميز الموجود

أضف تعليقات توضيحية للكود

اكتب اختبارات للوظائف الجديدة

تحديث الوثائق عند الضرورة

احترم ثقافة المجتمع المغربي

📄 الترخيص
هذا المشروع مرخص تحت رخصة MIT.

text
MIT License

Copyright (c) 2023 نظام التبرعات المغربي

يُمنح الإذن، مجانًا، لأي شخص يحصل على نسخة
من هذا البرنامج وملفات الوثائق المرتبطة به
(البرنامج)، للتعامل مع البرنامج دون قيود،
بما في ذلك على سبيل المثال لا الحصر الحقوق
في الاستخدام والنسخ والتعديل والدمج والنشر
والتوزيع والترخيص من الباطن و/أو بيع نسخ
من البرنامج، والسماح للأشخاص الذين يُزَوَّدُونَ
بالبرنامج بذلك، شريطة تضمين الإشعار أعلاه
لحقوق النشر وإشعار هذا الإذن في جميع النسخ
أو الأجزاء الأساسية من البرنامج.

يُقدَّم البرنامج "كما هو"، دون أي ضمان من أي نوع،
سواء كان صريحًا أو ضمنيًا، بما في ذلك على سبيل
المثال لا الحصر ضمانات القابلية للتسويق، والملاءمة
لغرض معين، وعدم الانتهاك. لا تتحمل المؤلفون أو
حاملو حقوق النشر بأي حال من الأحوال مسؤولية أي
مطالبة أو أضرار أو مسؤولية أخرى، سواء في إطار
العقد أو الضرر أو غير ذلك، الناشئة عن أو في اتصال
مع البرنامج أو الاستخدام أو المعاملات الأخرى في البرنامج.
📞 الدعم والاتصال
لأي استفسارات أو مشاكل:

الإبلاغ عن مشكلة: إنشاء Issue

اقتراح ميزة: إنشاء Feature Request

البريد الإلكتروني: support@donation.ma

الوثائق: راجع الويكي

🙏 الشكر والتقدير
فريق تطوير النظام

المجتمع المغربي للتبرعات الخيرية

جميع المساهمين والمتبرعين

المجتمع المفتوح المصدر

⚡ تم بناؤه بحب لخدمة المجتمع المغربي ❤️
