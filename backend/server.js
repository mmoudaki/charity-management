const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');

// تحميل متغيرات البيئة
dotenv.config();

// استيراد المسارات
const authRoutes = require('./routes/auth');
const donorRoutes = require('./routes/donors');
const donationRoutes = require('./routes/donations');
const patientRoutes = require('./routes/patients');
const adminRoutes = require('./routes/admins');
const reportRoutes = require('./routes/reports');
const suggestionRoutes = require('./routes/suggestions');

// استيراد قاعدة البيانات
const db = require('./db');

// إنشاء تطبيق Express
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware للسلامة
app.use(helmet());

// Middleware للـ CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost',
  credentials: true
}));

// Middleware لتحليل JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware للتسجيل
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 100, // حد 100 طلب لكل IP
  message: { error: 'لقد تجاوزت الحد المسموح به من الطلبات. يرجى المحاولة لاحقاً.' }
});
app.use('/api/', limiter);

// المسارات الأساسية
app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/admins', adminRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/suggestions', suggestionRoutes);

// الصفحة الرئيسية
app.get('/', (req, res) => {
  res.json({
    message: 'مرحباً بكم في نظام إدارة التبرعات المغربي 🕌',
    version: '1.0.0',
    api_docs: '/api/docs',
    endpoints: {
      donors: '/api/donors',
      donations: '/api/donations',
      patients: '/api/patients',
      reports: '/api/reports'
    }
  });
});

// مسار لفحص حالة النظام
app.get('/api/health', async (req, res) => {
  try {
    await db.authenticate();
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// معالجة الأخطاء 404
app.use((req, res, next) => {
  res.status(404).json({
    error: 'الصفحة غير موجودة',
    path: req.path,
    method: req.method
  });
});

// معالجة الأخطاء العامة
app.use((err, req, res, next) => {
  console.error('خطأ في الخادم:', err);
  
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'development' ? err.message : 'حدث خطأ في الخادم',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// تشغيل الخادم
const startServer = async () => {
  try {
    // الاتصال بقاعدة البيانات
    await db.authenticate();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح');

    // مزامنة النماذج مع قاعدة البيانات
    if (process.env.NODE_ENV === 'development') {
      await db.sync({ alter: true });
      console.log('✅ تم مزامنة النماذج مع قاعدة البيانات');
    }

    // تشغيل الخادم
    app.listen(PORT, () => {
      console.log(`🚀 الخادم يعمل على المنفذ ${PORT}`);
      console.log(`🔗 الرابط: http://localhost:${PORT}`);
      console.log('📊 لوحة التحكم: http://localhost');
      console.log('🗄️  phpMyAdmin: http://localhost:8080');
    });
  } catch (error) {
    console.error('❌ فشل في تشغيل الخادم:', error);
    process.exit(1);
  }
};

// تشغيل الخادم
startServer();

module.exports = app;