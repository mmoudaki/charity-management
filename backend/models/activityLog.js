const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const ActivityLog = sequelize.define('ActivityLog', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  admin_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'admins',
      key: 'id'
    }
  },
  action_type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'نوع الإجراء مطلوب' }
    }
  },
  table_name: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  record_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'وصف الإجراء مطلوب' }
    }
  },
  ip_address: {
    type: DataTypes.STRING(45),
    allowNull: true
  },
  user_agent: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'activity_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
  indexes: [
    {
      fields: ['admin_id']
    },
    {
      fields: ['action_type']
    },
    {
      fields: ['table_name']
    },
    {
      fields: ['created_at']
    }
  ]
});

// دوال المساعدة للنموذج
ActivityLog.prototype.getAdminDetails = async function() {
  if (!this.admin_id) return null;
  
  const { Admin } = require('./admin');
  return await Admin.findByPk(this.admin_id);
};

// دوال ثابتة لتسجيل الأنشطة
ActivityLog.log = async function(data) {
  try {
    return await this.create({
      admin_id: data.admin_id || null,
      action_type: data.action_type,
      table_name: data.table_name || null,
      record_id: data.record_id || null,
      description: data.description,
      ip_address: data.ip_address || null,
      user_agent: data.user_agent || null
    });
  } catch (error) {
    console.error('Error logging activity:', error);
    return null;
  }
};

ActivityLog.getRecentActivities = async function(limit = 100) {
  return await this.findAll({
    include: [
      {
        model: this.sequelize.models.Admin,
        attributes: ['id', 'full_name', 'email']
      }
    ],
    order: [['created_at', 'DESC']],
    limit: limit
  });
};

ActivityLog.getAdminActivities = async function(adminId, limit = 50) {
  return await this.findAll({
    where: { admin_id: adminId },
    order: [['created_at', 'DESC']],
    limit: limit
  });
};

module.exports = ActivityLog;