const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');

const PatientSuggestion = sequelize.define('PatientSuggestion', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  donor_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'donors',
      key: 'id'
    },
    validate: {
      notNull: { msg: 'المتبرع مطلوب' }
    }
  },
  full_name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'الاسم الكامل مطلوب' },
      len: { args: [2, 100], msg: 'يجب أن يكون الاسم بين 2 و 100 حرف' }
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  city: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  situation: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: { msg: 'وصف الحالة مطلوب' },
      len: { args: [10, 5000], msg: 'يجب أن يكون وصف الحالة بين 10 و 5000 حرف' }
    }
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('pending', 'reviewed', 'approved', 'rejected'),
    defaultValue: 'pending',
    validate: {
      isIn: {
        args: [['pending', 'reviewed', 'approved', 'rejected']],
        msg: 'حالة الاقتراح غير صالحة'
      }
    }
  },
  reviewed_by_admin_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'admins',
      key: 'id'
    }
  },
  review_notes: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'patient_suggestions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  indexes: [
    {
      fields: ['donor_id']
    },
    {
      fields: ['status']
    },
    {
      fields: ['reviewed_by_admin_id']
    },
    {
      fields: ['created_at']
    }
  ]
});

// دوال المساعدة للنموذج
PatientSuggestion.prototype.getDonorDetails = async function() {
  const { Donor } = require('./donor');
  return await Donor.findByPk(this.donor_id);
};

PatientSuggestion.prototype.getReviewerAdmin = async function() {
  if (!this.reviewed_by_admin_id) return null;
  
  const { Admin } = require('./admin');
  return await Admin.findByPk(this.reviewed_by_admin_id);
};

PatientSuggestion.prototype.approve = async function(adminId, notes = '') {
  this.status = 'approved';
  this.reviewed_by_admin_id = adminId;
  this.review_notes = notes;
  return await this.save();
};

PatientSuggestion.prototype.reject = async function(adminId, notes = '') {
  this.status = 'rejected';
  this.reviewed_by_admin_id = adminId;
  this.review_notes = notes;
  return await this.save();
};

// استعلامات مخصصة
PatientSuggestion.getPendingSuggestions = async function() {
  return await this.findAll({
    where: { status: 'pending' },
    include: [
      {
        model: this.sequelize.models.Donor,
        attributes: ['id', 'full_name', 'phone', 'email']
      }
    ],
    order: [['created_at', 'DESC']]
  });
};

PatientSuggestion.getByDonor = async function(donorId) {
  return await this.findAll({
    where: { donor_id: donorId },
    order: [['created_at', 'DESC']]
  });
};

module.exports = PatientSuggestion;