const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const Patient = sequelize.define('Patient', {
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
  age: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: { args: [0], msg: 'العمر يجب أن يكون موجباً' },
      max: { args: [150], msg: 'العمر غير منطقي' }
    }
  },
  city: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'المدينة مطلوبة' }
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true,
    validate: {
      notEmpty: { msg: 'رقم الهاتف مطلوب' }
    }
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  family_members: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    validate: {
      min: { args: [1], msg: 'يجب أن يكون عدد أفراد الأسرة 1 على الأقل' }
    }
  },
  monthly_income: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    validate: {
      min: { args: [0], msg: 'الدخل الشهري يجب أن يكون موجباً' }
    }
  },
  situation: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'وصف الحالة مطلوب' },
      len: { args: [10, 5000], msg: 'يجب أن يكون وصف الحالة بين 10 و 5000 حرف' }
    }
  },
  priority_level: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    defaultValue: 'medium',
    validate: {
      isIn: {
        args: [['low', 'medium', 'high', 'urgent']],
        msg: 'مستوى الأولوية غير صالح'
      }
    }
  },
  status: {
    type: DataTypes.ENUM('pending', 'active', 'completed', 'rejected'),
    defaultValue: 'pending',
    validate: {
      isIn: {
        args: [['pending', 'active', 'completed', 'rejected']],
        msg: 'حالة المحتاج غير صالحة'
      }
    }
  },
  total_received: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  suggested_by_donor_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'donors',
      key: 'id'
    }
  },
  assigned_admin_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'admins',
      key: 'id'
    }
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'patients',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  hooks: {
    beforeUpdate: async (patient) => {
      if (patient.changed('status') && patient.status === 'completed') {
        patient.priority_level = 'low';
      }
    }
  },
  indexes: [
    {
      fields: ['priority_level']
    },
    {
      fields: ['status']
    },
    {
      fields: ['city']
    },
    {
      fields: ['assigned_admin_id']
    },
    {
      fields: ['suggested_by_donor_id']
    }
  ]
});

// دوال المساعدة للنموذج
Patient.prototype.getDonationHistory = async function() {
  const { Donation } = require('./donation');
  return await Donation.findAll({
    where: { patient_id: this.id },
    include: [
      {
        model: this.sequelize.models.Donor,
        attributes: ['id', 'full_name', 'city']
      },
      {
        model: this.sequelize.models.Admin,
        attributes: ['id', 'full_name']
      }
    ],
    order: [['donation_date', 'DESC']]
  });
};

Patient.prototype.calculateTotalReceived = async function() {
  const { Donation } = require('./donation');
  const result = await Donation.sum('amount', {
    where: {
      patient_id: this.id,
      status: 'completed'
    }
  });
  
  this.total_received = result || 0;
  await this.save();
  
  return this.total_received;
};

Patient.prototype.getSuggestingDonor = async function() {
  if (!this.suggested_by_donor_id) return null;
  
  const { Donor } = require('./donor');
  return await Donor.findByPk(this.suggested_by_donor_id);
};

Patient.prototype.getAssignedAdmin = async function() {
  if (!this.assigned_admin_id) return null;
  
  const { Admin } = require('./admin');
  return await Admin.findByPk(this.assigned_admin_id);
};

// استعلامات مخصصة
Patient.findUrgentCases = async function() {
  return await this.findAll({
    where: {
      priority_level: 'urgent',
      status: ['pending', 'active']
    },
    include: [
      {
        model: this.sequelize.models.Donor,
        as: 'suggestingDonor',
        attributes: ['id', 'full_name', 'phone']
      }
    ],
    order: [['created_at', 'DESC']],
    limit: 50
  });
};

Patient.findByStatus = async function(status) {
  return await this.findAll({
    where: { status },
    order: [['priority_level', 'DESC'], ['created_at', 'ASC']]
  });
};

Patient.getStatistics = async function() {
  const stats = await this.sequelize.query(`
    SELECT 
      status,
      COUNT(*) as count,
      priority_level,
      AVG(total_received) as avg_received
    FROM patients
    GROUP BY status, priority_level
    ORDER BY status, priority_level DESC
  `, {
    type: this.sequelize.QueryTypes.SELECT
  });
  
  return stats;
};

module.exports = Patient;