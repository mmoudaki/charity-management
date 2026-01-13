const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const db = require('./db');
const donorRoutes = require('./routes/donors');
const donationRoutes = require('./routes/donations');
const patientRoutes = require('./routes/patients');
const adminRoutes = require('./routes/admins');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 3000;

// معدل الحد من الطلبات
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 دقيقة
    max: 100, // حد 100 طلب لكل IP
    message: {
        error: 'لقد تجاوزت عدد الطلبات المسموح بها، يرجى المحاولة لاحقاً'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
    origin: ['http://localhost', 'http://localhost:80', 'http://localhost:3000', '*'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(limiter);

// Middleware السجلات
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('Request body:', req.body);
    }
    next();
});

// Middleware المصادقة
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ 
            error: 'الوصول مرفوع. يرجى تسجيل الدخول' 
        });
    }
    
    try {
        const jwt = require('jsonwebtoken');
        const user = jwt.verify(token, process.env.JWT_SECRET);
        req.user = user;
        next();
    } catch (error) {
        console.error('JWT verification error:', error);
        return res.status(403).json({ 
            error: 'رمز المصادقة غير صالح أو منتهي الصلاحية' 
        });
    }
};

// Middleware التحقق من الصلاحيات
const requireSuperAdmin = (req, res, next) => {
    if (req.user.role !== 'super_admin') {
        return res.status(403).json({ 
            error: 'ليس لديك صلاحية الوصول إلى هذا المورد' 
        });
    }
    next();
};

// Middleware for role-based access control
function authorizeRoles(roles) {
    return (req, res, next) => {
        const userRole = req.user.role;
        if (!roles.includes(userRole)) {
            return res.status(403).json({ error: 'Access denied' });
        }
        next();
    };
}

// Routes العامة
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Fix admin password on startup
async function setupAdminPassword() {
    try {
        const bcrypt = require('bcryptjs');
        const admins = await db.query('SELECT * FROM admins WHERE email = ?', ['admin@donation.ma']);
        
        if (admins.length > 0) {
            const admin = admins[0];
            const isValidPassword = await bcrypt.compare('admin123', admin.password);
            
            if (!isValidPassword) {
                console.log('Updating admin password hash...');
                const hashedPassword = await bcrypt.hash('admin123', 10);
                await db.query('UPDATE admins SET password = ? WHERE email = ?', [hashedPassword, 'admin@donation.ma']);
                console.log('✅ Admin password updated successfully');
            }
        }
    } catch (error) {
        console.error('Error setting up admin password:', error);
    }
}

// تسجيل الدخول
app.post('/api/login', async (req, res) => {
    try {
        console.log('Login attempt:', { email: req.body?.email, bodyKeys: Object.keys(req.body || {}) });
        
        const email = req.body?.email;
        const password = req.body?.password;
        
        if (!email || !password) {
            return res.status(400).json({ 
                error: 'البريد الإلكتروني وكلمة المرور مطلوبان' 
            });
        }
        
        const admins = await db.query(
            'SELECT * FROM admins WHERE email = ? AND status = "active"',
            [email]
        );
        console.log('Database query result:', { email, rowsFound: admins.length, admins });
        
        if (admins.length === 0) {
            console.error('No admin found in database for email:', email);
            return res.status(401).json({ 
                error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' 
            });
        }
        
        const admin = admins[0];
        if (!admin) {
            console.error('Admin object is undefined');
            return res.status(500).json({ error: 'خطأ في الخادم' });
        }
        console.log('Admin found:', { id: admin.id, email: admin.email, hasPassword: !!admin.password });
        if (!admin.password) {
            console.error('Admin password is undefined. Database not initialized properly.');
            return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
        }
        const bcrypt = require('bcryptjs');
        console.log('Comparing passwords:', { providedPassword: password, storedHash: admin.password });
        const validPassword = await bcrypt.compare(password, admin.password);
        console.log('Password valid:', validPassword);
        
        if (!validPassword) {
            console.error('Password verification failed');
            return res.status(401).json({ 
                error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' 
            });
        }
        
        console.log('Password verified, generating token');
        const jwt = require('jsonwebtoken');
        const token = jwt.sign(
            { 
                id: admin.id, 
                email: admin.email, 
                role: admin.role,
                name: admin.full_name 
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        console.log('Token generated:', { token });
        
        res.json({
            token,
            admin: {
                id: admin.id,
                full_name: admin.full_name,
                email: admin.email,
                role: admin.role,
                phone: admin.phone
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            error: 'حدث خطأ في الخادم' 
        });
    }
});

// Routes المحمية
app.use('/api/donors', authenticateToken, donorRoutes);
app.use('/api/donations', authenticateToken, donationRoutes);
app.use('/api/patients', authenticateToken, patientRoutes);
app.use('/api/admins', authenticateToken, authorizeRoles(['admin', 'super_admin']), adminRoutes);
app.use('/api/reports', authenticateToken, reportRoutes);

// معالجة الأخطاء 404
app.use((req, res) => {
    res.status(404).json({ 
        error: 'الصفحة غير موجودة' 
    });
});

// معالجة أخطاء الخادم
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({ 
        error: 'حدث خطأ داخلي في الخادم',
        message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
});

// تشغيل الخادم
const server = app.listen(PORT, async () => {
    console.log(`✅ Server is running on port ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV}`);
    
    // Setup admin password on startup
    await setupAdminPassword();
});

// معالجة إغلاق الخادم بشكل أنيق
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
        db.close().then(() => {
            console.log('Database connection closed');
            process.exit(0);
        });
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
        db.close().then(() => {
            console.log('Database connection closed');
            process.exit(0);
        });
    });
});

module.exports = app;
