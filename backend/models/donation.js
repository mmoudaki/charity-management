const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');
const moment = require('moment');

const Donation = sequelize.define('Donation', {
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
  patient_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'patients',
      key: 'id'
    },
    validate: {
      notNull: { msg: 'المحتاج مطلوب' }
    }
  },
  admin_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'admins',
      key: 'id'
    },
    validate: {
      notNull: { msg: 'المدير المسؤول مطلوب' }
    }
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      notNull: { msg: 'المبلغ مطلوب' },
      min: { args: [0.01], msg: 'يجب أن يكون المبلغ أكبر من الصفر' }
    }
  },
  donation_type: {
    type: DataTypes.ENUM('cash', 'bank_transfer', 'check', 'online', 'other'),
    defaultValue: 'cash',
    validate: {
      isIn: {
        args: [['cash', 'bank_transfer', 'check', 'online', 'other']],
        msg: 'نوع التبرع غير صالح'
      }
    }
  },
  donation_date: {
    type: DataTypes.DATEONLY,
    allowNull: false,
    defaultValue: DataTypes.NOW,
    validate: {
      isDate: { msg: 'تاريخ غير صالح' }
    }
  },
  month_year: {
    type: DataTypes.STRING(7),
    allowNull: true,
    validate: {
      is: {
        args: /^\d{4}-\d{2}$/,
        msg: 'تنسيق الشهر يجب أن يكون YYYY-MM'
      }
    }
  },
  payment_method: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  receipt_number: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: {
      msg: 'رقم الإيصال مسجل مسبقاً'
    }
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  is_monthly: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_manual: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  status: {
    type: DataTypes.ENUM('pending', 'completed', 'cancelled', 'failed'),
    defaultValue: 'pending',
    validate: {
      isIn: {
        args: [['pending', 'completed', 'cancelled', 'failed']],
        msg: 'حالة التبرع غير صالحة'
      }
    }
  }
}, {
  tableName: 'donations',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  hooks: {
    beforeCreate: async (donation) => {
      // تعيين month_year تلقائياً
      if (!donation.month_year && donation.donation_date) {
        donation.month_year = moment(donation.donation_date).format('YYYY-MM');
      }
      
      // التأكد من أن donation_date هو تاريخ
      if (donation.donation_date && typeof donation.donation_date === 'string') {
        donation.donation_date = new Date(donation.donation_date);
      }
    },
    afterCreate: async (donation) => {
      try {
        // تحديث إحصائيات المتبرع
        const { Donor } = require('./donor');
        const donor = await Donor.findByPk(donation.donor_id);
        if (donor) {
          await donor.calculateTotalDonations();
          await donor.updateLastDonation();
        }
        
        // تحديث إحصائيات المحتاج
        const { Patient } = require('./patient');
        const patient = await Patient.findByPk(donation.patient_id);
        if (patient) {
          await patient.calculateTotalReceived();
        }
      } catch (error) {
        console.error('Error updating statistics after donation creation:', error);
      }
    },
    afterUpdate: async (donation) => {
      if (donation.changed('status') && donation.status === 'completed') {
        try {
          const { Donor } = require('./donor');
          const { Patient } = require('./patient');
          
          const donor = await Donor.findByPk(donation.donor_id);
          const patient = await Patient.findByPk(donation.patient_id);
          
          if (donor) await donor.calculateTotalDonations();
          if (patient) await patient.calculateTotalReceived();
        } catch (error) {
          console.error('Error updating statistics after donation update:', error);
        }
      }
    }
  },
  indexes: [
    {
      fields: ['donor_id']
    },
    {
      fields: ['patient_id']
    },
    {
      fields: ['admin_id']
    },
    {
      fields: ['donation_date']
    },
    {
      fields: ['month_year']
    },
    {
      fields: ['status']
    },
    {
      fields: ['receipt_number'],
      unique: true
    }
  ]
});

// دوال المساعدة للنموذج
Donation.prototype.getDonorDetails = async function() {
  const { Donor } = require('./donor');
  return await Donor.findByPk(this.donor_id);
};

Donation.prototype.getPatientDetails = async function() {
  const { Patient } = require('./patient');
  return await Patient.findByPk(this.patient_id);
};

Donation.prototype.getAdminDetails = async function() {
  const { Admin } = require('./admin');
  return await Admin.findByPk(this.admin_id);
};

// استعلامات مخصصة
Donation.getMonthlySummary = async function(yearMonth) {
  return await this.sequelize.query(`
    SELECT 
      month_year,
      COUNT(*) as total_donations,
      SUM(amount) as total_amount,
      COUNT(DISTINCT donor_id) as unique_donors,
      AVG(amount) as average_donation
    FROM donations 
    WHERE month_year = ? 
      AND status = 'completed'
    GROUP BY month_year
  `, {
    replacements: [yearMonth],
    type: this.sequelize.QueryTypes.SELECT
  });
};

Donation.getDonorHistory = async function(donorId) {
  return await this.findAll({
    where: { donor_id: donorId },
    include: [
      { 
        model: this.sequelize.models.Patient,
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

Donation.getPatientHistory = async function(patientId) {
  return await this.findAll({
    where: { patient_id: patientId },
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

module.exports = Donation;