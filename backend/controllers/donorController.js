const { Donor } = require('../models/donor');
const { Donation } = require('../models/donation');
const { ActivityLog } = require('../models/activityLog');
const { Op } = require('sequelize');

class DonorController {
  // الحصول على جميع المتبرعين
  static async getAllDonors(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        search = '',
        status = '',
        donor_type = '',
        city = '',
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = req.query;

      const offset = (page - 1) * limit;
      
      // بناء شروط البحث
      const where = {};
      
      if (status) where.status = status;
      if (donor_type) where.donor_type = donor_type;
      if (city) where.city = city;
      
      if (search) {
        where[Op.or] = [
          { full_name: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
          { phone: { [Op.like]: `%${search}%` } }
        ];
      }

      const { count, rows } = await Donor.findAndCountAll({
        where,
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
      console.error('Error fetching donors:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب بيانات المتبرعين',
        message: error.message
      });
    }
  }

  // الحصول على متبرع محدد
  static async getDonorById(req, res) {
    try {
      const donor = await Donor.findByPk(req.params.id);
      
      if (!donor) {
        return res.status(404).json({
          success: false,
          error: 'المتبرع غير موجود'
        });
      }

      res.json({
        success: true,
        data: donor
      });
    } catch (error) {
      console.error('Error fetching donor:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب بيانات المتبرع',
        message: error.message
      });
    }
  }

  // إنشاء متبرع جديد
  static async createDonor(req, res) {
    try {
      const donorData = req.body;
      
      // التأكد من أن المبلغ الشهري موجب
      if (donorData.monthly_amount && donorData.monthly_amount < 0) {
        return res.status(400).json({
          success: false,
          error: 'المبلغ الشهري يجب أن يكون موجباً'
        });
      }

      const donor = await Donor.create(donorData);

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'CREATE',
        table_name: 'donors',
        record_id: donor.id,
        description: `تم إنشاء متبرع جديد: ${donor.full_name}`
      });

      res.status(201).json({
        success: true,
        message: 'تم إنشاء المتبرع بنجاح',
        data: donor
      });
    } catch (error) {
      console.error('Error creating donor:', error);
      
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(400).json({
          success: false,
          error: 'البريد الإلكتروني مسجل مسبقاً'
        });
      }
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          error: 'بيانات غير صالحة',
          details: error.errors.map(err => err.message)
        });
      }

      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء إنشاء المتبرع',
        message: error.message
      });
    }
  }

  // تحديث متبرع
  static async updateDonor(req, res) {
    try {
      const donor = await Donor.findByPk(req.params.id);
      
      if (!donor) {
        return res.status(404).json({
          success: false,
          error: 'المتبرع غير موجود'
        });
      }

      const donorData = req.body;
      
      // منع تحديث المبلغ الإجمالي يدوياً
      if ('total_donations' in donorData) {
        delete donorData.total_donations;
      }

      await donor.update(donorData);

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'UPDATE',
        table_name: 'donors',
        record_id: donor.id,
        description: `تم تحديث بيانات المتبرع: ${donor.full_name}`
      });

      res.json({
        success: true,
        message: 'تم تحديث بيانات المتبرع بنجاح',
        data: donor
      });
    } catch (error) {
      console.error('Error updating donor:', error);
      
      if (error.name === 'SequelizeValidationError') {
        return res.status(400).json({
          success: false,
          error: 'بيانات غير صالحة',
          details: error.errors.map(err => err.message)
        });
      }

      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء تحديث بيانات المتبرع',
        message: error.message
      });
    }
  }

  // حذف متبرع
  static async deleteDonor(req, res) {
    try {
      const donor = await Donor.findByPk(req.params.id);
      
      if (!donor) {
        return res.status(404).json({
          success: false,
          error: 'المتبرع غير موجود'
        });
      }

      const donorName = donor.full_name;
      await donor.destroy();

      // تسجيل النشاط
      await ActivityLog.log({
        admin_id: req.admin.id,
        action_type: 'DELETE',
        table_name: 'donors',
        record_id: req.params.id,
        description: `تم حذف المتبرع: ${donorName}`
      });

      res.json({
        success: true,
        message: 'تم حذف المتبرع بنجاح'
      });
    } catch (error) {
      console.error('Error deleting donor:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء حذف المتبرع',
        message: error.message
      });
    }
  }

  // الحصول على تاريخ تبرعات المتبرع
  static async getDonorHistory(req, res) {
    try {
      const donor = await Donor.findByPk(req.params.id);
      
      if (!donor) {
        return res.status(404).json({
          success: false,
          error: 'المتبرع غير موجود'
        });
      }

      const donations = await Donation.getDonorHistory(req.params.id);

      res.json({
        success: true,
        data: {
          donor,
          donations
        }
      });
    } catch (error) {
      console.error('Error fetching donor history:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب تاريخ التبرعات',
        message: error.message
      });
    }
  }

  // الحصول على إحصائيات المتبرعين
  static async getDonorStats(req, res) {
    try {
      const totalDonors = await Donor.count();
      const activeDonors = await Donor.count({ where: { status: 'active' } });
      const monthlyDonors = await Donor.count({ where: { donor_type: 'monthly', status: 'active' } });
      
      // إجمالي التبرعات من المتبرعين النشطين
      const totalDonations = await Donor.sum('total_donations', {
        where: { status: 'active' }
      });

      // المتبرعين حسب المدينة
      const donorsByCity = await Donor.findAll({
        attributes: [
          'city',
          [Donor.sequelize.fn('COUNT', Donor.sequelize.col('id')), 'count']
        ],
        where: { status: 'active' },
        group: ['city'],
        order: [[Donor.sequelize.fn('COUNT', Donor.sequelize.col('id')), 'DESC']]
      });

      // المتبرعين حسب النوع
      const donorsByType = await Donor.findAll({
        attributes: [
          'donor_type',
          [Donor.sequelize.fn('COUNT', Donor.sequelize.col('id')), 'count']
        ],
        where: { status: 'active' },
        group: ['donor_type']
      });

      res.json({
        success: true,
        data: {
          totalDonors,
          activeDonors,
          monthlyDonors,
          totalDonations: totalDonations || 0,
          donorsByCity,
          donorsByType
        }
      });
    } catch (error) {
      console.error('Error fetching donor stats:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء جلب إحصائيات المتبرعين',
        message: error.message
      });
    }
  }

  // البحث المتقدم في المتبرعين
  static async searchDonors(req, res) {
    try {
      const { query, city, donor_type, min_amount, max_amount } = req.query;
      
      const where = { status: 'active' };
      
      if (query) {
        where[Op.or] = [
          { full_name: { [Op.like]: `%${query}%` } },
          { email: { [Op.like]: `%${query}%` } },
          { phone: { [Op.like]: `%${query}%` } }
        ];
      }
      
      if (city) where.city = city;
      if (donor_type) where.donor_type = donor_type;
      
      if (min_amount || max_amount) {
        where.total_donations = {};
        if (min_amount) where.total_donations[Op.gte] = parseFloat(min_amount);
        if (max_amount) where.total_donations[Op.lte] = parseFloat(max_amount);
      }

      const donors = await Donor.findAll({
        where,
        order: [['total_donations', 'DESC']],
        limit: 100
      });

      res.json({
        success: true,
        data: donors
      });
    } catch (error) {
      console.error('Error searching donors:', error);
      res.status(500).json({
        success: false,
        error: 'حدث خطأ أثناء البحث في المتبرعين',
        message: error.message
      });
    }
  }
}

module.exports = DonorController;