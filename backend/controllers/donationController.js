const { Donation } = require('../models/donation');
const { Donor } = require('../models/donor');
const { Patient } = require('../models/patient');
const { Admin } = require('../models/admin');
const { ActivityLog } = require('../models/activityLog');
const { Op } = require('sequelize');
const moment = require('moment');

class DonationController {
  // الحصول على جميع التبرعات
  static async getAllDonations(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        status = '',
        donation_type = '',
        month_year = '',
        start_date = '',
        end_date = '',
        sortBy = 'donation_date',
        sortOrder = 'DESC'
      } = req.query;

      const offset = (page - 1) * limit;
      
      // بناء شروط البحث
      const where = {};
      
      if (status) where.status = status;
      if (donation_type) where.donation_type = donation_type;
      if (month_year) where.month_year = month_year;
      
      if (start_date || end_date) {
        where.donation_date = {};
        if (start_date) where.donation_date[Op.gte] = start_date;
        if (end_date) where.donation_date[Op.lte] = end_date;
      }

      const { count, rows } = await Donation.findAndCountAll({
        where,
        include: [
          {
            model: Donor,
            attributes: ['id', 'full_name', 'phone', 'city']
          },
          {
            model: Patient,
            attributes: ['id', 'full_name', 'city']
          },
          {
            model: Admin,
            attributes: ['id', 'full_name']
          }
        ],
        order: [[sortBy, sortOrder.toUpperCase()]],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({
        success: true,
        data: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          pages: Math.ceil(count / limit),
          limit: parseInt(limit)
        }
      });
    } catch (error) {
      console.error('Error fetching donations:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب بيانات التبرعات',
        message: error.message
      });
    }
  }

  // الحصول على تبرع محدد
  static async getDonationById(req, res) {
    try {
      const donation = await Donation.findByPk(req.params.id, {
        include: [
          {
            model: Donor,
            attributes: ['id', 'full_name', 'phone', 'email', 'city']
          },
          {
            model: Patient,
            attributes: ['id', 'full_name', 'phone', 'city', 'situation']
          },
          {
            model: Admin,
            attributes: ['id', 'full_name', 'email']
          }
        ]
      });
      
      if (!donation) {
        return res.status(404).json({
          success: false,
          error: 'التبرع غير موجود'
        });
      }

      res.json({
        success: true,
        data: donation
      });
    } catch (error) {
      console.error('Error fetching donation:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب بيانات التبرع',
        message: error.message
      });
    }
  }

  // إنشاء تبرع جديد (يدوي)
  static async createDonation(req, res) {
    try {
      const donationData = req.body;
      
      // تعيين المدير الحالي كمدير مسؤول
      donationData.admin_id = req.admin.id;
      donationData.is_manual = true;

      // التحقق من وجود المتبرع والمحتاج
      const donor = await Donor.findByPk(donationData.donor_id);
      const patient = await Patient.findByPk(donationData.patient_id);
      
      if (!donor) {
        return res.status(404).json({
          success: false,
          error: 'المتبرع غير موجود'
        });
      }
      
      if (!patient) {
        return res.status(404).json({
          success: false,
          error: 'المحتاج غير موجود'
        });
      }

      // التأكد من أن تاريخ التبرع هو تاريخ صالح
      if (!donationData.donation_date) {
        donationData.donation_date = new Date();
      }

      const donation = await Donation.create(donationData);

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'CREATE',
        table_name: 'donations',
        record_id: donation.id,
        description: `تم إنشاء تبرع جديد بمبلغ ${donation.amount} من ${donor.full_name} لـ ${patient.full_name}`
      });

      res.status(201).json({
        success: true,
        message: 'تم تسجيل التبرع بنجاح',
        data: donation
      });
    } catch (error) {
      console.error('Error creating donation:', error);
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          error: 'بيانات غير صالحة',
          details: error.errors.map(err => err.message)
        });
      }

      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء تسجيل التبرع',
        message: error.message
      });
    }
  }

  // تحديث تبرع
  static async updateDonation(req, res) {
    try {
      const donation = await Donation.findByPk(req.params.id);
      
      if (!donation) {
        return res.status(404).json({
          success: false,
          error: 'التبرع غير موجود'
        });
      }

      const donationData = req.body;
      
      // منع تحديث بعض الحقول
      delete donationData.donor_id;
      delete donationData.patient_id;
      delete donationData.admin_id;

      await donation.update(donationData);

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'UPDATE',
        table_name: 'donations',
        record_id: donation.id,
        description: `تم تحديث بيانات التبرع رقم ${donation.id}`
      });

      res.json({
        success: true,
        message: 'تم تحديث بيانات التبرع بنجاح',
        data: donation
      });
    } catch (error) {
      console.error('Error updating donation:', error);
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          error: 'بيانات غير صالحة',
          details: error.errors.map(err => err.message)
        });
      }

      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء تحديث بيانات التبرع',
        message: error.message
      });
    }
  }

  // حذف تبرع
  static async deleteDonation(req, res) {
    try {
      const donation = await Donation.findByPk(req.params.id);
      
      if (!donation) {
        return res.status(404).json({
          success: false,
          error: 'التبرع غير موجود'
        });
      }

      await donation.destroy();

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'DELETE',
        table_name: 'donations',
        record_id: req.params.id,
        description: `تم حذف التبرع رقم ${req.params.id}`
      });

      res.json({
        success: true,
        message: 'تم حذف التبرع بنجاح'
      });
    } catch (error) {
      console.error('Error deleting donation:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء حذف التبرع',
        message: error.message
      });
    }
  }

  // تحديث حالة التبرع
  static async updateDonationStatus(req, res) {
    try {
      const donation = await Donation.findByPk(req.params.id);
      
      if (!donation) {
        return res.status(404).json({
          success: false,
          error: 'التبرع غير موجود'
        });
      }

      const { status, notes } = req.body;
      
      if (!status) {
        return res.status(400).json({
          success: false,
          error: 'حالة التبرع مطلوبة'
        });
      }

      await donation.update({ status, notes });

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'STATUS_UPDATE',
        table_name: 'donations',
        record_id: donation.id,
        description: `تم تحديث حالة التبرع رقم ${donation.id} إلى ${status}`
      });

      res.json({
        success: true,
        message: 'تم تحديث حالة التبرع بنجاح',
        data: donation
      });
    } catch (error) {
      console.error('Error updating donation status:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء تحديث حالة التبرع',
        message: error.message
      });
    }
  }

  // الحصول على إحصائيات التبرعات
  static async getDonationStats(req, res) {
    try {
      const {
        start_date = moment().startOf('month').format('YYYY-MM-DD'),
        end_date = moment().endOf('month').format('YYYY-MM-DD')
      } = req.query;

      // إجمالي التبرعات
      const totalDonations = await Donation.sum('amount', {
        where: {
          status: 'completed',
          donation_date: {
            [Op.between]: [start_date, end_date]
          }
        }
      });

      // عدد التبرعات
      const donationCount = await Donation.count({
        where: {
          status: 'completed',
          donation_date: {
            [Op.between]: [start_date, end_date]
          }
        }
      });

      // عدد المتبرعين المميزين
      const uniqueDonors = await Donation.count({
        distinct: true,
        col: 'donor_id',
        where: {
          status: 'completed',
          donation_date: {
            [Op.between]: [start_date, end_date]
          }
        }
      });

      // التبرعات حسب النوع
      const donationsByType = await Donation.findAll({
        attributes: [
          'donation_type',
          [Donation.sequelize.fn('COUNT', Donation.sequelize.col('id')), 'count'],
          [Donation.sequelize.fn('SUM', Donation.sequelize.col('amount')), 'total']
        ],
        where: {
          status: 'completed',
          donation_date: {
            [Op.between]: [start_date, end_date]
          }
        },
        group: ['donation_type']
      });

      // التبرعات حسب الشهر
      const monthlyDonations = await Donation.findAll({
        attributes: [
          'month_year',
          [Donation.sequelize.fn('COUNT', Donation.sequelize.col('id')), 'count'],
          [Donation.sequelize.fn('SUM', Donation.sequelize.col('amount')), 'total']
        ],
        where: {
          status: 'completed',
          month_year: {
            [Op.ne]: null
          }
        },
        group: ['month_year'],
        order: [['month_year', 'DESC']],
        limit: 12
      });

      // أكبر تبرع
      const largestDonation = await Donation.findOne({
        where: {
          status: 'completed',
          donation_date: {
            [Op.between]: [start_date, end_date]
          }
        },
        include: [
          {
            model: Donor,
            attributes: ['id', 'full_name']
          }
        ],
        order: [['amount', 'DESC']]
      });

      res.json({
        success: true,
        data: {
          totalDonations: totalDonations || 0,
          donationCount,
          uniqueDonors,
          averageDonation: donationCount > 0 ? (totalDonations / donationCount) : 0,
          donationsByType,
          monthlyDonations,
          largestDonation,
          dateRange: { start_date, end_date }
        }
      });
    } catch (error) {
      console.error('Error fetching donation stats:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب إحصائيات التبرعات',
        message: error.message
      });
    }
  }

  // تصدير التبرعات
  static async exportDonations(req, res) {
    try {
      const { format = 'csv', start_date, end_date } = req.query;
      
      const where = { status: 'completed' };
      
      if (start_date || end_date) {
        where.donation_date = {};
        if (start_date) where.donation_date[Op.gte] = start_date;
        if (end_date) where.donation_date[Op.lte] = end_date;
      }

      const donations = await Donation.findAll({
        where,
        include: [
          {
            model: Donor,
            attributes: ['full_name', 'phone', 'email', 'city']
          },
          {
            model: Patient,
            attributes: ['full_name', 'city']
          },
          {
            model: Admin,
            attributes: ['full_name']
          }
        ],
        order: [['donation_date', 'DESC']]
      });

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="donations.json"');
        return res.json(donations);
      }

      // CSV format
      const csvHeaders = [
        'ID', 'التاريخ', 'المبلغ', 'النوع', 'الحالة', 'المتبرع', 'هاتف المتبرع',
        'المدينة', 'المحتاج', 'مدينة المحتاج', 'المدير المسؤول'
      ];

      const csvRows = donations.map(d => [
        d.id,
        d.donation_date,
        d.amount,
        d.donation_type,
        d.status,
        d.Donor.full_name,
        d.Donor.phone,
        d.Donor.city,
        d.Patient.full_name,
        d.Patient.city,
        d.Admin.full_name
      ]);

      const csvContent = [
        csvHeaders.join(','),
        ...csvRows.map(row => row.join(','))
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="donations.csv"');
      res.send(csvContent);

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'EXPORT',
        table_name: 'donations',
        description: `تم تصدير ${donations.length} تبرع بتنسيق ${format}`
      });
    } catch (error) {
      console.error('Error exporting donations:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء تصدير التبرعات',
        message: error.message
      });
    }
  }

  // معالجة التبرعات الشهرية
  static async processMonthlyDonations(req, res) {
    try {
      const { month_year = moment().format('YYYY-MM') } = req.body;
      
      // الحصول على المتبرعين الشهريين النشطين
      const monthlyDonors = await Donor.findAll({
        where: {
          donor_type: 'monthly',
          status: 'active',
          donation_status: 'active',
          monthly_amount: { [Op.gt]: 0 }
        }
      });

      const results = {
        totalDonors: monthlyDonors.length,
        processed: 0,
        skipped: 0,
        failed: 0,
        donations: []
      };

      // معالجة كل متبرع شهري
      for (const donor of monthlyDonors) {
        try {
          // التحقق مما إذا كان التبرع الشهري قد تم بالفعل لهذا الشهر
          const existingDonation = await Donation.findOne({
            where: {
              donor_id: donor.id,
              month_year,
              is_monthly: true
            }
          });

          if (existingDonation) {
            results.skipped++;
            continue;
          }

          // الحصول على محتاج عشوائي بحاجة للمساعدة
          const patient = await Patient.findOne({
            where: {
              status: 'active',
              priority_level: { [Op.in]: ['high', 'urgent'] }
            },
            order: this.sequelize.random()
          });

          if (!patient) {
            results.skipped++;
            continue;
          }

          // إنشاء التبرع الشهري
          const donation = await Donation.create({
            donor_id: donor.id,
            patient_id: patient.id,
            admin_id: req.admin.id,
            amount: donor.monthly_amount,
            donation_type: 'bank_transfer',
            donation_date: new Date(),
            month_year,
            is_monthly: true,
            is_manual: false,
            status: 'completed'
          });

          results.processed++;
          results.donations.push(donation);
        } catch (error) {
          console.error(`Error processing monthly donation for donor ${donor.id}:`, error);
          results.failed++;
        }
      }

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'MONTHLY_PROCESSING',
        table_name: 'donations',
        description: `تمت معالجة التبرعات الشهرية لشهر ${month_year}: ${results.processed} تبرعات تمت معالجتها`
      });

      res.json({
        success: true,
        message: `تمت معالجة التبرعات الشهرية بنجاح لشهر ${month_year}`,
        data: results
      });
    } catch (error) {
      console.error('Error processing monthly donations:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء معالجة التبرعات الشهرية',
        message: error.message
      });
    }
  }
}

module.exports = DonationController;