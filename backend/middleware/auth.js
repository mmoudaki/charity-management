const jwt = require('jsonwebtoken');
const { Admin } = require('../models/admin');
const { ActivityLog } = require('../models/activityLog');

// Middleware للمصادقة
const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      throw new Error('رمز الدخول مطلوب');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
    const admin = await Admin.findByPk(decoded.id);

    if (!admin || admin.status !== 'active') {
      throw new Error('المستخدم غير موجود أو غير نشط');
    }

    req.admin = admin;
    req.token = token;
    
    // تسجيل نشاط الدخول
    await ActivityLog.log({
      admin_id: admin.id,
      action_type: 'API_ACCESS',
      description: `وصول إلى ${req.method} ${req.originalUrl}`,
      ip_address: req.ip,
      user_agent: req.get('user-agent')
    });

    next();
  } catch (error) {
    res.status(401).json({
      error: 'يرجى تسجيل الدخول للوصول إلى هذا المورد',
      message: error.message
    });
  }
};

// Middleware للصلاحيات (Super Admin فقط)
const requireSuperAdmin = (req, res, next) => {
  if (req.admin.role !== 'super_admin') {
    return res.status(403).json({
      error: 'غير مصرح',
      message: 'هذا الإجراء يتطلب صلاحيات مدير عام'
    });
  }
  next();
};

// Middleware للصلاحيات (Admin أو Super Admin)
const requireAdmin = (req, res, next) => {
  if (!['admin', 'super_admin'].includes(req.admin.role)) {
    return res.status(403).json({
      error: 'غير مصرح',
      message: 'هذا الإجراء يتطلب صلاحيات مدير على الأقل'
    });
  }
  next();
};

// Middleware لتسجيل الأنشطة
const logActivity = (actionType, tableName = null) => {
  return async (req, res, next) => {
    // تسجيل النشاط بعد اكتمال الطلب
    const oldJson = res.json;
    res.json = function(data) {
      // تسجيل النشاط إذا كان الطلب ناجحاً
      if (res.statusCode >= 200 && res.statusCode < 300) {
        ActivityLog.log({
          admin_id: req.admin?.id,
          action_type: actionType,
          table_name: tableName,
          record_id: req.params.id || null,
          description: `${actionType}: ${req.method} ${req.originalUrl}`,
          ip_address: req.ip,
          user_agent: req.get('user-agent')
        }).catch(console.error);
      }
      
      return oldJson.call(this, data);
    };
    next();
  };
};

module.exports = {
  authenticate,
  requireSuperAdmin,
  requireAdmin,
  logActivity
};