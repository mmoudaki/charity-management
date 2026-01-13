const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config();

// إنشاء اتصال Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME || 'charity_db',
  process.env.DB_USER || 'charity_user',
  process.env.DB_PASSWORD || 'charity_pass',
  {
    host: process.env.DB_HOST || 'mysql',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    dialectOptions: {
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      supportBigNumbers: true,
      bigNumberStrings: true
    },
    timezone: '+00:00',
    define: {
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      timestamps: true,
      underscored: false
    }
  }
);

// اختبار الاتصال
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ الاتصال بقاعدة البيانات ناجح');
    return true;
  } catch (error) {
    console.error('❌ فشل الاتصال بقاعدة البيانات:', error);
    return false;
  }
};

// مزامنة النماذج
const syncModels = async (force = false) => {
  try {
    await sequelize.sync({ force });
    console.log('✅ تم مزامنة النماذج مع قاعدة البيانات');
    return true;
  } catch (error) {
    console.error('❌ فشل في مزامنة النماذج:', error);
    return false;
  }
};

// تصدير الاتصال والدوال المساعدة
module.exports = {
  sequelize,
  testConnection,
  syncModels,
  Sequelize
};