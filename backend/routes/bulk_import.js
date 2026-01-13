#!/usr/bin/env node

const { sequelize } = require('./db');
const { Donor } = require('./models/donor');
const { Patient } = require('./models/patient');
const { Admin } = require('./models/admin');
const { Donation } = require('./models/donation');
const bcrypt = require('bcryptjs');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

// إنشاء واجهة سطر الأوامر
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// بيانات مثال للمتبرعين
const sampleDonors = [
  {
    full_name: 'أحمد الزروالي',
    email: 'ahmed.zarouali@example.com',
    phone: '0612345678',
    city: 'الدار البيضاء',
    address: 'حي السلام، شارع النخيل',
    donor_type: 'monthly',
    monthly_amount: 500.00,
    donation_status: 'active',
    notes: 'متبرع نشط منذ 2020'
  },
  {
    full_name: 'فاطمة العلوي',
    email: 'fatima.alaoui@example.com',
    phone: '0623456789',
    city: 'الرباط',
    address: 'حي الرياض، شارع الحسن الثاني',
    donor_type: 'individual',
    monthly_amount: 0.00,
    donation_status: 'active',
    notes: 'متبرعة عند المناسبات'
  },
  {
    full_name: 'شركة الأمل للتجارة',
    email: 'info@al-amal.com',
    phone: '0522334455',
    city: 'مراكش',
    address: 'المنطقة الصناعية، ص.ب 1234',
    donor_type: 'company',
    monthly_amount: 1000.00,
    donation_status: 'active',
    notes: 'شركة راعية'
  },
  {
    full_name: 'يوسف القادري',
    email: 'youssef.kadiri@example.com',
    phone: '0634567890',
    city: 'فاس',
    address: 'المدينة القديمة، درب القليعة',
    donor_type: 'monthly',
    monthly_amount: 300.00,
    donation_status: 'active',
    notes: 'متبرع شهري منتظم'
  },
  {
    full_name: 'خديجة بناني',
    email: 'khadija.bennani@example.com',
    phone: '0645678901',
    city: 'طنجة',
    address: 'حي المريسة، شارع محمد الخامس',
    donor_type: 'individual',
    monthly_amount: 0.00,
    donation_status: 'active',
    notes: 'متبرعة جديدة'
  }
];

// بيانات مثال للمحتاجين
const samplePatients = [
  {
    full_name: 'محمد أمين',
    age: 45,
    city: 'الدار البيضاء',
    phone: '0600112233',
    address: 'حي سيدي مؤمن، عمارة 5',
    family_members: 5,
    monthly_income: 1500.00,
    situation: 'أسرة مكونة من 5 أفراد، الأب مريض بالسكري ولا يستطيع العمل، يحتاجون مساعدة في تكاليف العلاج والسكن',
    priority_level: 'high',
    status: 'active',
    notes: 'حالة إنسانية صعبة'
  },
  {
    full_name: 'عائشة محمد',
    age: 32,
    city: 'الرباط',
    phone: '0600223344',
    address: 'حي أكدال، شارع فلسطين',
    family_members: 3,
    monthly_income: 1200.00,
    situation: 'أرملة مع طفلين، تعمل في تنظيف المنازل، تحتاج مساعدة في مصاريف المدارس والعلاج',
    priority_level: 'urgent',
    status: 'active',
    notes: 'تحتاج دعم شهري'
  },
  {
    full_name: 'الحسن العلمي',
    age: 60,
    city: 'فاس',
    phone: '0600334455',
    address: 'فاس البالي، حي الصفارين',
    family_members: 2,
    monthly_income: 800.00,
    situation: 'مسن مريض بالقلب، يعيش مع زوجته المريضة، يحتاجان للعلاج والتأهيل',
    priority_level: 'medium',
    status: 'pending',
    notes: 'بحاجة لتقييم طبي'
  },
  {
    full_name: 'نورة الحسني',
    age: 28,
    city: 'مراكش',
    phone: '0600445566',
    address: 'حي الداوديات، عمارة الياسمين',
    family_members: 4,
    monthly_income: 2000.00,
    situation: 'أسرة لاجئة سورية، الأب يعمل في البناء بشكل غير منتظم، يحتاجون مساعدة في الإيجار والغذاء',
    priority_level: 'high',
    status: 'active',
    notes: 'حالة لاجئين'
  },
  {
    full_name: 'عبد الإله الريفي',
    age: 50,
    city: 'طنجة',
    phone: '0600556677',
    address: 'حي بني مكادة، شارع الجيش الملكي',
    family_members: 6,
    monthly_income: 1800.00,
    situation: 'أب يعمل في الصيد، تعرض لحادث وأصيب في ظهره، لا يستطيع العمل حالياً، الأسرة بدون مصدر دخل',
    priority_level: 'urgent',
    status: 'active',
    notes: 'حالة عاجلة تحتاج تدخل سريع'
  }
];

// دالة للسؤال
const question = (query) => new Promise(resolve => rl.question(query, resolve));

// الدالة الرئيسية
async function main() {
  console.log('🚀 نظام استيراد بيانات نظام التبرعات المغربي');
  console.log('=' .repeat(50));
  
  try {
    // الاتصال بقاعدة البيانات
    console.log('🔗 جاري الاتصال بقاعدة البيانات...');
    await sequelize.authenticate();
    console.log('✅ تم الاتصال بقاعدة البيانات بنجاح');
    
    // عرض الخيارات
    console.log('\n📊 اختر نوع البيانات المراد استيرادها:');
    console.log('1. المتبرعين');
    console.log('2. المحتاجين');
    console.log('3. التبرعات');
    console.log('4. جميع البيانات (متبرعين + محتاجين + تبرعات)');
    console.log('5. بيانات الاختبار الكاملة');
    console.log('6. استيراد من ملف CSV');
    console.log('0. الخروج');
    
    const choice = await question('\n👉 الرجاء إدخال رقم الخيار: ');
    
    switch (choice) {
      case '1':
        await importDonors();
        break;
      case '2':
        await importPatients();
        break;
      case '3':
        await importDonations();
        break;
      case '4':
        await importAll();
        break;
      case '5':
        await importTestData();
        break;
      case '6':
        await importFromCSV();
        break;
      case '0':
        console.log('👋 مع السلامة!');
        break;
      default:
        console.log('❌ خيار غير صالح');
    }
    
  } catch (error) {
    console.error('❌ حدث خطأ:', error.message);
  } finally {
    rl.close();
    await sequelize.close();
  }
}

// استيراد المتبرعين
async function importDonors() {
  console.log('\n📝 جاري استيراد بيانات المتبرعين...');
  
  const count = await question('👉 كم عدد المتبرعين المراد إنشاءهم؟ (اترك فارغاً للبيانات الافتراضية): ');
  
  let donorsToImport;
  if (count && !isNaN(count)) {
    donorsToImport = Array(parseInt(count)).fill().map((_, i) => ({
      full_name: `متبرع تجريبي ${i + 1}`,
      email: `donor${i + 1}@example.com`,
      phone: `06${10000000 + i}`,
      city: ['الدار البيضاء', 'الرباط', 'مراكش', 'فاس', 'طنجة'][i % 5],
      donor_type: ['monthly', 'individual', 'company'][i % 3],
      monthly_amount: [500, 300, 1000, 200, 0][i % 5],
      donation_status: 'active',
      status: 'active'
    }));
  } else {
    donorsToImport = sampleDonors;
  }
  
  const confirm = await question(`\n⚠️  سيتم إنشاء ${donorsToImport.length} متبرع. هل تريد المتابعة؟ (نعم/لا): `);
  
  if (confirm.toLowerCase() !== 'نعم' && confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('❌ تم إلغاء العملية');
    return;
  }
  
  try {
    const createdDonors = await Donor.bulkCreate(donorsToImport, {
      validate: true,
      individualHooks: false
    });
    
    console.log(`✅ تم إنشاء ${createdDonors.length} متبرع بنجاح`);
    
    // عرض بعض البيانات المنشأة
    console.log('\n📋 بعض المتبرعين المنشأة:');
    createdDonors.slice(0, 3).forEach(donor => {
      console.log(`  - ${donor.full_name} (${donor.phone}) - ${donor.city}`);
    });
    
  } catch (error) {
    console.error('❌ خطأ في استيراد المتبرعين:', error.message);
  }
}

// استيراد المحتاجين
async function importPatients() {
  console.log('\n📝 جاري استيراد بيانات المحتاجين...');
  
  const count = await question('👉 كم عدد المحتاجين المراد إنشاءهم؟ (اترك فارغاً للبيانات الافتراضية): ');
  
  let patientsToImport;
  if (count && !isNaN(count)) {
    patientsToImport = Array(parseInt(count)).fill().map((_, i) => ({
      full_name: `محتاج تجريبي ${i + 1}`,
      age: 20 + (i % 50),
      city: ['الدار البيضاء', 'الرباط', 'مراكش', 'فاس', 'طنجة'][i % 5],
      phone: `06${20000000 + i}`,
      family_members: 1 + (i % 6),
      monthly_income: 500 + (i % 1500),
      situation: `وصف الحالة للمحتاج التجريبي ${i + 1}. هذه حالة اختبارية تحتاج للمساعدة.`,
      priority_level: ['low', 'medium', 'high', 'urgent'][i % 4],
      status: ['pending', 'active'][i % 2]
    }));
  } else {
    patientsToImport = samplePatients;
  }
  
  const confirm = await question(`\n⚠️  سيتم إنشاء ${patientsToImport.length} محتاج. هل تريد المتابعة؟ (نعم/لا): `);
  
  if (confirm.toLowerCase() !== 'نعم' && confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('❌ تم إلغاء العملية');
    return;
  }
  
  try {
    const createdPatients = await Patient.bulkCreate(patientsToImport, {
      validate: true,
      individualHooks: false
    });
    
    console.log(`✅ تم إنشاء ${createdPatients.length} محتاج بنجاح`);
    
    // عرض بعض البيانات المنشأة
    console.log('\n📋 بعض المحتاجين المنشأة:');
    createdPatients.slice(0, 3).forEach(patient => {
      console.log(`  - ${patient.full_name} (${patient.age} سنة) - ${patient.city} - ${patient.priority_level}`);
    });
    
  } catch (error) {
    console.error('❌ خطأ في استيراد المحتاجين:', error.message);
  }
}

// استيراد التبرعات
async function importDonations() {
  console.log('\n📝 جاري استيراد بيانات التبرعات...');
  
  // الحصول على بعض المتبرعين والمحتاجين لإنشاء تبرعات
  const donors = await Donor.findAll({ limit: 10 });
  const patients = await Patient.findAll({ limit: 10 });
  const admins = await Admin.findAll({ limit: 1 });
  
  if (donors.length === 0 || patients.length === 0) {
    console.log('❌ يجب إنشاء متبرعين ومحتاجين أولاً');
    return;
  }
  
  const count = await question(`👉 كم عدد التبرعات المراد إنشاءها؟ (1-100): `);
  const donationCount = Math.min(parseInt(count) || 20, 100);
  
  const donationsToImport = Array(donationCount).fill().map((_, i) => {
    const donor = donors[Math.floor(Math.random() * donors.length)];
    const patient = patients[Math.floor(Math.random() * patients.length)];
    const admin = admins[0];
    const donationDate = new Date(Date.now() - Math.floor(Math.random() * 365 * 24 * 60 * 60 * 1000));
    
    return {
      donor_id: donor.id,
      patient_id: patient.id,
      admin_id: admin.id,
      amount: [100, 200, 300, 500, 1000][Math.floor(Math.random() * 5)],
      donation_type: ['cash', 'bank_transfer', 'check'][Math.floor(Math.random() * 3)],
      donation_date: donationDate,
      month_year: `${donationDate.getFullYear()}-${String(donationDate.getMonth() + 1).padStart(2, '0')}`,
      receipt_number: `REC-${1000 + i}`,
      status: 'completed',
      is_manual: true
    };
  });
  
  const confirm = await question(`\n⚠️  سيتم إنشاء ${donationsToImport.length} تبرع. هل تريد المتابعة؟ (نعم/لا): `);
  
  if (confirm.toLowerCase() !== 'نعم' && confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('❌ تم إلغاء العملية');
    return;
  }
  
  try {
    const createdDonations = await Donation.bulkCreate(donationsToImport, {
      validate: true,
      individualHooks: false
    });
    
    console.log(`✅ تم إنشاء ${createdDonations.length} تبرع بنجاح`);
    
    // تحديث إحصائيات المتبرعين والمحتاجين
    console.log('🔄 جاري تحديث الإحصائيات...');
    
    for (const donor of donors) {
      await donor.calculateTotalDonations();
      await donor.updateLastDonation();
    }
    
    for (const patient of patients) {
      await patient.calculateTotalReceived();
    }
    
    console.log('✅ تم تحديث الإحصائيات بنجاح');
    
  } catch (error) {
    console.error('❌ خطأ في استيراد التبرعات:', error.message);
  }
}

// استيراد جميع البيانات
async function importAll() {
  console.log('\n📝 جاري استيراد جميع البيانات...');
  
  const confirm = await question('⚠️  سيتم إنشاء متبرعين ومحتاجين وتبرعات. هل تريد المتابعة؟ (نعم/لا): ');
  
  if (confirm.toLowerCase() !== 'نعم' && confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('❌ تم إلغاء العملية');
    return;
  }
  
  await importDonors();
  await importPatients();
  await importDonations();
}

// استيراد بيانات الاختبار الكاملة
async function importTestData() {
  console.log('\n🧪 جاري إنشاء بيانات اختبار كاملة...');
  
  const confirm = await question('⚠️  سيتم إنشاء نظام اختبار كامل. هل تريد المتابعة؟ (نعم/لا): ');
  
  if (confirm.toLowerCase() !== 'نعم' && confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('❌ تم إلغاء العملية');
    return;
  }
  
  try {
    // 1. إنشاء مديرين
    console.log('👤 جاري إنشاء المديرين...');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const admins = await Admin.bulkCreate([
      {
        full_name: 'المدير العام',
        email: 'admin@charity.ma',
        password: hashedPassword,
        phone: '0612345678',
        role: 'super_admin'
      },
      {
        full_name: 'مدير الفرع',
        email: 'manager@charity.ma',
        password: hashedPassword,
        phone: '0623456789',
        role: 'admin'
      }
    ]);
    console.log(`✅ تم إنشاء ${admins.length} مدير`);
    
    // 2. إنشاء متبرعين
    console.log('👥 جاري إنشاء المتبرعين...');
    const donors = await Donor.bulkCreate(sampleDonors);
    console.log(`✅ تم إنشاء ${donors.length} متبرع`);
    
    // 3. إنشاء محتاجين
    console.log('🏥 جاري إنشاء المحتاجين...');
    const patients = await Patient.bulkCreate(samplePatients);
    console.log(`✅ تم إنشاء ${patients.length} محتاج`);
    
    // 4. إنشاء تبرعات
    console.log('💰 جاري إنشاء التبرعات...');
    const donations = [];
    const admin = admins[0];
    
    // تبرعات شهرية منتظمة
    for (let i = 0; i < 12; i++) {
      const month = i + 1;
      const donationDate = new Date(2024, month - 1, 15);
      
      donations.push({
        donor_id: donors[0].id,
        patient_id: patients[0].id,
        admin_id: admin.id,
        amount: donors[0].monthly_amount,
        donation_type: 'bank_transfer',
        donation_date: donationDate,
        month_year: `2024-${String(month).padStart(2, '0')}`,
        receipt_number: `MONTHLY-2024-${String(month).padStart(2, '0')}`,
        status: 'completed',
        is_monthly: true,
        is_manual: false
      });
    }
    
    // تبرعات متنوعة
    const donationTypes = ['cash', 'bank_transfer', 'check', 'online'];
    for (let i = 0; i < 20; i++) {
      const donor = donors[Math.floor(Math.random() * donors.length)];
      const patient = patients[Math.floor(Math.random() * patients.length)];
      const daysAgo = Math.floor(Math.random() * 365);
      const donationDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      
      donations.push({
        donor_id: donor.id,
        patient_id: patient.id,
        admin_id: admin.id,
        amount: [100, 200, 300, 500, 1000][Math.floor(Math.random() * 5)],
        donation_type: donationTypes[Math.floor(Math.random() * donationTypes.length)],
        donation_date: donationDate,
        month_year: `${donationDate.getFullYear()}-${String(donationDate.getMonth() + 1).padStart(2, '0')}`,
        receipt_number: `DON-${1000 + i}`,
        status: 'completed',
        is_manual: true
      });
    }
    
    const createdDonations = await Donation.bulkCreate(donations, {
      validate: true,
      individualHooks: false
    });
    console.log(`✅ تم إنشاء ${createdDonations.length} تبرع`);
    
    // 5. تحديث الإحصائيات
    console.log('📊 جاري تحديث الإحصائيات...');
    for (const donor of donors) {
      await donor.calculateTotalDonations();
      await donor.updateLastDonation();
    }
    
    for (const patient of patients) {
      await patient.calculateTotalReceived();
    }
    
    console.log('\n🎉 تم إنشاء نظام اختبار كامل بنجاح!');
    console.log('\n📋 ملخص النظام:');
    console.log(`   👤 ${admins.length} مدير`);
    console.log(`   👥 ${donors.length} متبرع`);
    console.log(`   🏥 ${patients.length} محتاج`);
    console.log(`   💰 ${createdDonations.length} تبرع`);
    console.log('\n🔑 بيانات الدخول:');
    console.log('   البريد: admin@charity.ma');
    console.log('   كلمة المرور: admin123');
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء بيانات الاختبار:', error.message);
  }
}

// استيراد من ملف CSV
async function importFromCSV() {
  console.log('\n📄 استيراد من ملف CSV');
  
  const filePath = await question('👉 أدخل مسار ملف CSV (أو اسحب الملف إلى الترمنال): ');
  
  if (!fs.existsSync(filePath)) {
    console.log('❌ الملف غير موجود');
    return;
  }
  
  const fileContent = fs.readFileSync(filePath, 'utf8');
  const lines = fileContent.split('\n').filter(line => line.trim());
  
  if (lines.length < 2) {
    console.log('❌ ملف CSV فارغ أو به صف واحد فقط');
    return;
  }
  
  const headers = lines[0].split(',').map(h => h.trim());
  const dataType = await question('👉 ما نوع البيانات في الملف؟ (donors/patients/donations): ');
  
  console.log(`\n📊 تم العثور على ${lines.length - 1} صف في الملف`);
  const confirm = await question('هل تريد المتابعة؟ (نعم/لا): ');
  
  if (confirm.toLowerCase() !== 'نعم' && confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
    console.log('❌ تم إلغاء العملية');
    return;
  }
  
  try {
    let importedCount = 0;
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const record = {};
      
      headers.forEach((header, index) => {
        record[header] = values[index] || '';
      });
      
      try {
        switch (dataType.toLowerCase()) {
          case 'donors':
            await Donor.create(record);
            break;
          case 'patients':
            await Patient.create(record);
            break;
          case 'donations':
            // تحويل القيم الرقمية
            if (record.amount) record.amount = parseFloat(record.amount);
            if (record.donor_id) record.donor_id = parseInt(record.donor_id);
            if (record.patient_id) record.patient_id = parseInt(record.patient_id);
            if (record.admin_id) record.admin_id = parseInt(record.admin_id);
            
            // تعيين مدير افتراضي إذا لم يكن موجوداً
            if (!record.admin_id) {
              const admin = await Admin.findOne();
              if (admin) record.admin_id = admin.id;
            }
            
            await Donation.create(record);
            break;
          default:
            console.log(`❌ نوع بيانات غير معروف: ${dataType}`);
            return;
        }
        
        importedCount++;
        
        // عرض تقدم
        if (i % 10 === 0) {
          process.stdout.write(`\r🔄 جاري الاستيراد... ${i}/${lines.length - 1}`);
        }
      } catch (error) {
        console.log(`\n⚠️  خطأ في الصف ${i}: ${error.message}`);
      }
    }
    
    console.log(`\n✅ تم استيراد ${importedCount} سجل بنجاح من أصل ${lines.length - 1}`);
    
  } catch (error) {
    console.error('❌ خطأ في استيراد الملف:', error.message);
  }
}

// تشغيل البرنامج
if (require.main === module) {
  main();
}

module.exports = {
  importDonors,
  importPatients,
  importDonations,
  importTestData,
  importFromCSV
};