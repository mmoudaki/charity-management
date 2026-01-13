const { DataTypes } = require('sequelize');
const { sequelize } = require('../db');
const bcrypt = require('bcryptjs');

const Donor = sequelize.define('Donor', {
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
    allowNull: true,
    unique: {
      msg: 'البريد الإلكتروني مسجل مسبقاً'
    },
    validate: {
      isEmail: { msg: 'صيغة البريد الإلكتروني غير صحيحة' }
    }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'رقم الهاتف مطلوب' }
    }
  },
  city: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  donor_type: {
    type: DataTypes.ENUM('individual', 'company', 'monthly', 'once'),
    defaultValue: 'individual',
    validate: {
      isIn: {
        args: [['individual', 'company', 'monthly', 'once']],
        msg: 'نوع المتبرع غير صالح'
      }
    }
  },
  monthly_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    validate: {
      min: { args: [0], msg: 'يجب أن تكون القيمة موجبة' }
    }
  },
  donation_status: {
    type: DataTypes.ENUM('active', 'inactive', 'suspended'),
    defaultValue: 'active',
    validate: {
      isIn: {
        args: [['active', 'inactive', 'suspended']],
        msg: 'حالة التبرع غير صالحة'
      }
    }
  },
  total_donations: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  last_donation_date: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  next_donation_date: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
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
  tableName: 'donors',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  hooks: {
    beforeUpdate: async (donor) => {
      if (donor.changed('monthly_amount')) {
        donor.donation_status = donor.monthly_amount > 0 ? 'active' : 'inactive';
      }
    }
  },
  indexes: [
    {
      fields: ['status']
    },
    {
      fields: ['donation_status']
    },
    {
      fields: ['city']
    },
    {
      fields: ['donor_type']
    }
  ]
});

// دوال المساعدة للنموذج
Donor.prototype.getDonationHistory = async function() {
  const { Donation } = require('./donation');
  return await Donation.findAll({
    where: { donor_id: this.id },
    order: [['donation_date', 'DESC']],
    limit: 100
  });
};

Donor.prototype.calculateTotalDonations = async function() {
  const { Donation } = require('./donation');
  const result = await Donation.sum('amount', {
    where: {
      donor_id: this.id,
      status: 'completed'
    }
  });
  
  this.total_donations = result || 0;
  await this.save();
  
  return this.total_donations;
};

Donor.prototype.updateLastDonation = async function() {
  const { Donation } = require('./donation');
  const lastDonation = await Donation.findOne({
    where: {
      donor_id: this.id,
      status: 'completed'
    },
    order: [['donation_date', 'DESC']]
  });
  
  if (lastDonation) {
    this.last_donation_date = lastDonation.donation_date;
    await this.save();
  }
  
  return this.last_donation_date;
};

// استعلامات مخصصة
Donor.findActiveMonthlyDonors = async function() {
  return await this.findAll({
    where: {
      donor_type: 'monthly',
      donation_status: 'active',
      status: 'active'
    },
    order: [['full_name', 'ASC']]
  });
};

Donor.findOverdueDonors = async function() {
  return await this.sequelize.query(`
    SELECT d.*, 
           DATEDIFF(CURDATE(), COALESCE(last_donation_date, created_at)) as days_overdue
    FROM donors d
    WHERE donation_status = 'active' 
      AND monthly_amount > 0 
      AND (next_donation_date IS NULL OR next_donation_date < CURDATE())
      AND status = 'active'
    ORDER BY days_overdue DESC
  `, {
    model: Donor,
    mapToModel: true
  });
};

module.exports = Donor;