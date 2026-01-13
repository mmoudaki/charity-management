const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const Admin = sequelize.define('Admin', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  full_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'الاسم الكامل مطلوب' },
      len: { args: [2, 100], msg: 'يجب أن يكون الاسم بين 2 و 100 حرف' }
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: {
      msg: 'البريد الإلكتروني مسجل مسبقاً'
    },
    validate: {
      isEmail: { msg: 'صيغة البريد الإلكتروني غير صحيحة' },
      notEmpty: { msg: 'البريد الإلكتروني مطلوب' }
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'كلمة المرور مطلوبة' },
      len: { args: [6, 100], msg: 'يجب أن تكون كلمة المرور بين 6 و 100 حرف' }
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    validate: {
      notEmpty: { msg: 'رقم الهاتف مطلوب' }
    }
  },
  role: {
    type: DataTypes.ENUM('super_admin', 'admin'),
    defaultValue: 'admin',
    validate: {
      isIn: {
        args: [['super_admin', 'admin']],
        msg: 'الدور غير صالح'
      }
    }
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive'),
    defaultValue: 'active',
    validate: {
      isIn: {
        args: [['active', 'inactive']],
        msg: 'الحالة غير صالحة'
      }
    }
  }
}, {
  tableName: 'admins',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  hooks: {
    beforeCreate: async (admin) => {
      if (admin.password) {
        admin.password = await bcrypt.hash(admin.password, 10);
      }
    },
    beforeUpdate: async (admin) => {
      if (admin.changed('password')) {
        admin.password = await bcrypt.hash(admin.password, 10);
      }
    }
  },
  indexes: [
    {
      fields: ['email'],
      unique: true
    },
    {
      fields: ['status']
    },
    {
      fields: ['role']
    }
  ]
});

// دوال المساعدة للنموذج
Admin.prototype.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

Admin.prototype.generateAuthToken = function() {
  const token = jwt.sign(
    {
      id: this.id,
      email: this.email,
      role: this.role,
      name: this.full_name
    },
    process.env.JWT_SECRET || 'your_jwt_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  
  return token;
};

Admin.prototype.getAssignedPatients = async function() {
  const { Patient } = require('./patient');
  return await Patient.findAll({
    where: { assigned_admin_id: this.id },
    order: [['priority_level', 'DESC'], ['created_at', 'ASC']]
  });
};

Admin.prototype.getManagedDonations = async function() {
  const { Donation } = require('./donation');
  return await Donation.findAll({
    where: { admin_id: this.id },
    include: [
      {
        model: this.sequelize.models.Donor,
        attributes: ['id', 'full_name']
      },
      {
        model: this.sequelize.models.Patient,
        attributes: ['id', 'full_name']
      }
    ],
    order: [['donation_date', 'DESC']],
    limit: 100
  });
};

// دوال ثابتة
Admin.findByEmail = async function(email) {
  return await this.findOne({ where: { email } });
};

Admin.verifyToken = async function(token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
    return await this.findByPk(decoded.id);
  } catch (error) {
    return null;
  }
};

// إخفاء كلمة المرور عند التحويل إلى JSON
Admin.prototype.toJSON = function() {
  const values = Object.assign({}, this.get());
  delete values.password;
  return values;
};

module.exports = Admin;