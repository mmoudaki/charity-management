-- إنشاء قاعدة البيانات
CREATE DATABASE IF NOT EXISTS charity_db;
USE charity_db;

-- جدول المديرين
CREATE TABLE admins (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('super_admin', 'admin') DEFAULT 'admin',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- جدول المتبرعين
CREATE TABLE donors (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20) NOT NULL,
    city VARCHAR(50),
    address TEXT,
    donor_type ENUM('individual', 'company', 'monthly', 'once') DEFAULT 'individual',
    monthly_amount DECIMAL(10, 2) DEFAULT 0.00,
    donation_status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
    total_donations DECIMAL(10, 2) DEFAULT 0.00,
    last_donation_date DATE,
    next_donation_date DATE,
    notes TEXT,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- جدول المحتاجين
CREATE TABLE patients (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    age INT,
    city VARCHAR(50) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    family_members INT DEFAULT 1,
    monthly_income DECIMAL(10, 2) DEFAULT 0.00,
    situation TEXT NOT NULL,
    priority_level ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('pending', 'active', 'completed', 'rejected') DEFAULT 'pending',
    total_received DECIMAL(10, 2) DEFAULT 0.00,
    suggested_by_donor_id INT,
    assigned_admin_id INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (suggested_by_donor_id) REFERENCES donors(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- جدول التبرعات
CREATE TABLE donations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    patient_id INT NOT NULL,
    admin_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    donation_type ENUM('cash', 'bank_transfer', 'check', 'online', 'other') DEFAULT 'cash',
    donation_date DATE NOT NULL,
    month_year VARCHAR(7), -- YYYY-MM format
    payment_method VARCHAR(50),
    receipt_number VARCHAR(50) UNIQUE,
    notes TEXT,
    is_monthly BOOLEAN DEFAULT FALSE,
    is_manual BOOLEAN DEFAULT TRUE,
    status ENUM('pending', 'completed', 'cancelled', 'failed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE,
    INDEX idx_donation_date (donation_date),
    INDEX idx_month_year (month_year)
);

-- جدول سجل التبرعات الشهرية
CREATE TABLE monthly_donation_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    month_year VARCHAR(7) NOT NULL,
    status ENUM('pending', 'processed', 'failed', 'skipped') DEFAULT 'pending',
    processed_at TIMESTAMP NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    UNIQUE KEY unique_donor_month (donor_id, month_year)
);

-- جدول اقتراحات المحتاجين من المتبرعين
CREATE TABLE patient_suggestions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    city VARCHAR(50),
    situation TEXT NOT NULL,
    address TEXT,
    status ENUM('pending', 'reviewed', 'approved', 'rejected') DEFAULT 'pending',
    reviewed_by_admin_id INT,
    review_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by_admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- جدول سجل الأنشطة
CREATE TABLE activity_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id INT,
    action_type VARCHAR(50) NOT NULL,
    table_name VARCHAR(50),
    record_id INT,
    description TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
);

-- جدول الإعدادات
CREATE TABLE settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(50) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    category VARCHAR(50),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- إدراج المدير الافتراضي
INSERT INTO admins (full_name, email, password, phone, role, status) VALUES
('المدير العام', 'admin@charity.ma', '$2b$10$YourHashedPasswordHere', '0612345678', 'super_admin', 'active');

-- إدراج بعض المتبرعين كمثال
INSERT INTO donors (full_name, email, phone, city, donor_type, monthly_amount, donation_status) VALUES
('أحمد الزروالي', 'ahmed@example.com', '0600112233', 'الدار البيضاء', 'monthly', 500.00, 'active'),
('فاطمة العلوي', 'fatima@example.com', '0600223344', 'الرباط', 'individual', 0.00, 'active'),
('شركة الأمل', 'company@example.com', '0522334455', 'مراكش', 'company', 1000.00, 'active');

-- إدراج بعض المحتاجين كمثال
INSERT INTO patients (full_name, age, city, phone, family_members, monthly_income, situation, priority_level, status) VALUES
('محمد أمين', 45, 'الدار البيضاء', '0600334455', 5, 1500.00, 'أسرة تعاني من ظروف صعبة وتحتاج للمساعدة في العلاج', 'high', 'active'),
('خديجة بنت أحمد', 32, 'الرباط', '0600445566', 3, 1200.00, 'أرملة مع أطفال تحتاج للمساعدة في السكن', 'urgent', 'active'),
('يوسف القادري', 60, 'فاس', '0600556677', 2, 800.00, 'مسن مريض يحتاج للعلاج والتأهيل', 'medium', 'pending');

-- إدراج بعض التبرعات كمثال
INSERT INTO donations (donor_id, patient_id, admin_id, amount, donation_type, donation_date, receipt_number, status) VALUES
(1, 1, 1, 500.00, 'bank_transfer', CURDATE(), 'REC-001', 'completed'),
(2, 2, 1, 300.00, 'cash', CURDATE(), 'REC-002', 'completed'),
(3, 3, 1, 1000.00, 'check', CURDATE(), 'REC-003', 'pending');

-- إدراج إعدادات النظام
INSERT INTO settings (setting_key, setting_value, setting_type, category, description) VALUES
('site_name', 'نظام التبرعات المغربي', 'string', 'general', 'اسم الموقع'),
('currency', 'MAD', 'string', 'general', 'العملة المستخدمة'),
('default_monthly_date', '5', 'string', 'donations', 'اليوم الافتراضي لسحب التبرعات الشهرية'),
('notification_email', 'notifications@charity.ma', 'string', 'notifications', 'البريد الإلكتروني للإشعارات');

-- إنشاء الفهرس لتحسين الأداء
CREATE INDEX idx_donors_status ON donors(status);
CREATE INDEX idx_patients_priority ON patients(priority_level, status);
CREATE INDEX idx_donations_status ON donations(status);
CREATE INDEX idx_donations_donor ON donations(donor_id, donation_date);
CREATE INDEX idx_donations_patient ON donations(patient_id, donation_date);