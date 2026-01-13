-- ===== قاعدة بيانات نظام التبرعات المغربي =====
-- إصدار: 1.0.0
-- تاريخ الإنشاء: 2023-10-05

-- إنشاء قاعدة البيانات
CREATE DATABASE IF NOT EXISTS donation_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE donation_db;

-- ===== جدول المديرين =====
CREATE TABLE admins (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('super_admin', 'admin') DEFAULT 'admin',
    status ENUM('active', 'inactive') DEFAULT 'active',
    last_login DATETIME,
    login_attempts INT DEFAULT 0,
    locked_until DATETIME,
    reset_token VARCHAR(255),
    reset_token_expiry DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_status (status),
    INDEX idx_role (role)
);

-- ===== جدول المتبرعين =====
CREATE TABLE donors (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    city VARCHAR(50) NOT NULL,
    address TEXT,
    donor_type ENUM('individual', 'company', 'organization') DEFAULT 'individual',
    monthly_donation DECIMAL(10, 2) DEFAULT 0,
    donation_status ENUM('active', 'paused', 'cancelled') DEFAULT 'active',
    last_donation_date DATE,
    next_donation_date DATE,
    total_donations DECIMAL(15, 2) DEFAULT 0,
    notes TEXT,
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_city (city),
    INDEX idx_status (status),
    INDEX idx_donation_status (donation_status),
    INDEX idx_email (email),
    INDEX idx_monthly_donation (monthly_donation)
);

-- ===== جدول المحتاجين =====
CREATE TABLE patients (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    age INT,
    city VARCHAR(50) NOT NULL,
    address TEXT,
    phone VARCHAR(20),
    family_members INT DEFAULT 1,
    monthly_income DECIMAL(10, 2) DEFAULT 0,
    situation TEXT NOT NULL,
    priority_level ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('pending', 'active', 'helped', 'rejected') DEFAULT 'pending',
    suggested_by INT,
    assigned_admin_id INT,
    total_received DECIMAL(15, 2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (suggested_by) REFERENCES donors(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_admin_id) REFERENCES admins(id) ON DELETE SET NULL,
    INDEX idx_city (city),
    INDEX idx_status (status),
    INDEX idx_priority (priority_level),
    INDEX idx_suggested_by (suggested_by),
    INDEX idx_assigned_admin (assigned_admin_id)
);

-- ===== جدول التبرعات =====
CREATE TABLE donations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    patient_id INT,
    admin_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    donation_type ENUM('cash', 'bank_transfer', 'online', 'other') DEFAULT 'cash',
    donation_date DATE NOT NULL,
    month_year VARCHAR(7) NOT NULL,
    payment_status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    receipt_number VARCHAR(50) UNIQUE,
    notes TEXT,
    is_monthly BOOLEAN DEFAULT FALSE,
    is_manual BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE,
    INDEX idx_donor (donor_id),
    INDEX idx_patient (patient_id),
    INDEX idx_admin (admin_id),
    INDEX idx_month_year (month_year),
    INDEX idx_donation_date (donation_date),
    INDEX idx_payment_status (payment_status),
    INDEX idx_receipt_number (receipt_number)
);

-- ===== جدول سجل التبرعات الشهرية =====
CREATE TABLE monthly_donation_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    month_year VARCHAR(7) NOT NULL,
    expected_amount DECIMAL(10, 2),
    actual_amount DECIMAL(10, 2),
    payment_date DATE,
    status ENUM('pending', 'paid', 'missed', 'cancelled') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    UNIQUE KEY unique_donor_month (donor_id, month_year),
    INDEX idx_donor_month (donor_id, month_year),
    INDEX idx_status (status)
);

-- ===== جدول اقتراحات الحالات =====
CREATE TABLE patient_suggestions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    donor_id INT NOT NULL,
    patient_name VARCHAR(100) NOT NULL,
    patient_age INT,
    patient_city VARCHAR(50),
    patient_situation TEXT NOT NULL,
    contact_info VARCHAR(100),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    reviewed_by INT,
    review_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donors(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES admins(id) ON DELETE SET NULL,
    INDEX idx_donor (donor_id),
    INDEX idx_status (status),
    INDEX idx_reviewed_by (reviewed_by)
);

-- ===== جدول سجل الأنشطة =====
CREATE TABLE activity_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id INT,
    action_type VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    table_name VARCHAR(50),
    record_id INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL,
    INDEX idx_admin (admin_id),
    INDEX idx_action_type (action_type),
    INDEX idx_created_at (created_at)
);

-- ===== جدول الإعدادات =====
CREATE TABLE settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type ENUM('string', 'number', 'boolean', 'json', 'array') DEFAULT 'string',
    category VARCHAR(50),
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_key (setting_key),
    INDEX idx_category (category)
);

-- ===== جدول النسخ الاحتياطية =====
CREATE TABLE backups (
    id INT PRIMARY KEY AUTO_INCREMENT,
    filename VARCHAR(255) NOT NULL,
    filepath VARCHAR(500) NOT NULL,
    file_size BIGINT,
    backup_type ENUM('full', 'partial') DEFAULT 'full',
    status ENUM('success', 'failed', 'pending') DEFAULT 'pending',
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- ===== محفزات قاعدة البيانات =====

-- محفز لتحديث إجمالي تبرعات المتبرع
DELIMITER $$
CREATE TRIGGER update_donor_total_after_donation
AFTER INSERT ON donations
FOR EACH ROW
BEGIN
    UPDATE donors 
    SET total_donations = total_donations + NEW.amount,
        last_donation_date = NEW.donation_date,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.donor_id;
    
    -- إذا كان تبرعاً شهرياً مكتملاً، تحديث تاريخ التبرع القادم
    IF NEW.is_monthly = TRUE AND NEW.payment_status = 'completed' THEN
        UPDATE donors 
        SET next_donation_date = DATE_ADD(NEW.donation_date, INTERVAL 1 MONTH)
        WHERE id = NEW.donor_id;
    END IF;
END$$
DELIMITER ;

-- محفز لتحديث إجمالي ما تم تلقيه للمحتاج
DELIMITER $$
CREATE TRIGGER update_patient_total_after_donation
AFTER INSERT ON donations
FOR EACH ROW
BEGIN
    IF NEW.patient_id IS NOT NULL THEN
        UPDATE patients 
        SET total_received = total_received + NEW.amount,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.patient_id;
    END IF;
END$$
DELIMITER ;

-- محفز لتسجيل سجل النشاط عند إضافة تبرع
DELIMITER $$
CREATE TRIGGER log_donation_activity
AFTER INSERT ON donations
FOR EACH ROW
BEGIN
    INSERT INTO activity_logs (admin_id, action_type, description, table_name, record_id)
    VALUES (NEW.admin_id, 'CREATE', 
            CONCAT('تم إضافة تبرع جديد بقيمة ', NEW.amount, ' درهم'), 
            'donations', NEW.id);
END$$
DELIMITER ;

-- محفز لتسجيل سجل النشاط عند تحديث حالة التبرع
DELIMITER $$
CREATE TRIGGER log_donation_status_change
AFTER UPDATE ON donations
FOR EACH ROW
BEGIN
    IF OLD.payment_status != NEW.payment_status THEN
        INSERT INTO activity_logs (admin_id, action_type, description, table_name, record_id)
        VALUES (NEW.admin_id, 'UPDATE', 
                CONCAT('تم تغيير حالة التبرع من ', OLD.payment_status, ' إلى ', NEW.payment_status), 
                'donations', NEW.id);
    END IF;
END$$
DELIMITER ;

-- ===== إدخال البيانات الأولية =====

-- إدخال مدير عام
INSERT INTO admins (full_name, email, password, phone, role) VALUES
('المدير العام', 'admin@donation.ma', '$2b$10$wSZrB8gKnWb1gkEvVUH13e9lZLwMxlZyqJZNSWqFo.UZxPEKkB5y6', '0612345678', 'super_admin');

-- إدخال متبرعين نموذجيين
INSERT INTO donors (full_name, email, phone, city, donor_type, monthly_donation, donation_status) VALUES
('أحمد المرابط', 'ahmed@example.com', '0612345678', 'الدار البيضاء', 'individual', 500.00, 'active'),
('شركة الأمل للتجارة', 'company@hope.ma', '0522123456', 'الرباط', 'company', 2000.00, 'active'),
('جمعية الخير المغربية', 'info@charity.ma', '0533123456', 'فاس', 'organization', 1000.00, 'active'),
('محمد أمين', 'mohamed@example.com', '0623456789', 'مراكش', 'individual', 300.00, 'paused'),
('فاطمة الزهراء', 'fatima@example.com', '0634567890', 'طنجة', 'individual', 200.00, 'active');

-- إدخال محتاجين نموذجيين
INSERT INTO patients (full_name, age, city, situation, priority_level, status) VALUES
('يوسف القادري', 45, 'الدار البيضاء', 'أرمل مع 3 أطفال، يعمل في وظيفة مؤقتة، يحتاج إلى مساعدة في الإيجار والمصاريف المدرسية', 'high', 'active'),
('سعيد البوعزاوي', 60, 'الرباط', 'مسن يعاني من أمراض مزمنة بدون تأمين صحي، يحتاج إلى مساعدة في العلاج والدواء', 'urgent', 'active'),
('عائشة المحمدي', 32, 'فاس', 'أم عازفة مع طفلين، تعمل في الخياطة، تحتاج إلى مساعدة في الإيجار والمصاريف اليومية', 'medium', 'active'),
('خالد الريسوني', 28, 'مراكش', 'شاب مصاب بحادث سير، يحتاج إلى عملية جراحية، الوضع المادي صعب', 'urgent', 'pending');

-- إدخال تبرعات نموذجية
INSERT INTO donations (donor_id, patient_id, admin_id, amount, donation_date, month_year, donation_type, payment_status, is_monthly) VALUES
(1, 1, 1, 500.00, DATE_SUB(CURDATE(), INTERVAL 1 MONTH), DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m'), 'bank_transfer', 'completed', TRUE),
(2, 2, 1, 1000.00, DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 15 DAY), '%Y-%m'), 'online', 'completed', FALSE),
(3, 3, 1, 500.00, DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 7 DAY), '%Y-%m'), 'cash', 'completed', TRUE),
(1, NULL, 1, 500.00, CURDATE(), DATE_FORMAT(CURDATE(), '%Y-%m'), 'bank_transfer', 'pending', TRUE);

-- إدخال سجلات التبرعات الشهرية
INSERT INTO monthly_donation_logs (donor_id, month_year, expected_amount, actual_amount, status) VALUES
(1, DATE_FORMAT(CURDATE(), '%Y-%m'), 500.00, 500.00, 'paid'),
(3, DATE_FORMAT(CURDATE(), '%Y-%m'), 1000.00, 500.00, 'paid'),
(5, DATE_FORMAT(CURDATE(), '%Y-%m'), 200.00, NULL, 'pending');

-- إدخال إعدادات النظام
INSERT INTO settings (setting_key, setting_value, setting_type, category, description, is_public) VALUES
('system_name', 'نظام التبرعات المغربي', 'string', 'general', 'اسم النظام', TRUE),
('system_version', '1.0.0', 'string', 'general', 'إصدار النظام', TRUE),
('contact_email', 'info@donation.ma', 'string', 'general', 'البريد الإلكتروني للتواصل', TRUE),
('contact_phone', '0522000000', 'string', 'general', 'رقم الهاتف للتواصل', TRUE),
('default_currency', 'MAD', 'string', 'financial', 'العملة الافتراضية', TRUE),
('monthly_donation_reminder_days', '7', 'number', 'notifications', 'أيام تذكير التبرعات الشهرية', FALSE),
('enable_email_notifications', 'true', 'boolean', 'notifications', 'تفعيل الإشعارات البريدية', FALSE),
('max_login_attempts', '5', 'number', 'security', 'الحد الأقصى لمحاولات تسجيل الدخول', FALSE),
('session_timeout_minutes', '30', 'number', 'security', 'مهلة انتهاء الجلسة بالدقائق', FALSE);

-- إدخال سجلات الأنشطة النموذجية
INSERT INTO activity_logs (admin_id, action_type, description, table_name, record_id) VALUES
(1, 'LOGIN', 'تسجيل دخول المدير العام', 'admins', 1),
(1, 'CREATE', 'تم إضافة متبرع جديد: أحمد المرابط', 'donors', 1),
(1, 'CREATE', 'تم إضافة محتاج جديد: يوسف القادري', 'patients', 1),
(1, 'CREATE', 'تم إضافة تبرع جديد بقيمة 500.00 درهم', 'donations', 1);

-- ===== إنشاء المستخدم ومنح الصلاحيات =====
CREATE USER IF NOT EXISTS 'donation_user'@'%' IDENTIFIED BY 'donation_pass';
GRANT ALL PRIVILEGES ON donation_db.* TO 'donation_user'@'%';
FLUSH PRIVILEGES;

-- ===== رسالة نجاح =====
SELECT '✅ قاعدة البيانات تم إنشاؤها بنجاح!' AS message;
