const mysql = require('mysql2/promise');
require('dotenv').config();

class Database {
    constructor() {
        this.pool = null;
        this.init();
    }

    init() {
        this.pool = mysql.createPool({
            host: process.env.DB_HOST || 'mysql',
            user: process.env.DB_USER || 'donation_user',
            password: process.env.DB_PASSWORD || 'donation_pass',
            database: process.env.DB_NAME || 'donation_db',
            port: process.env.DB_PORT || 3306,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            charset: 'utf8mb4',
            timezone: '+00:00',
            enableKeepAlive: true,
            keepAliveInitialDelay: 0,
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
        });

        // اختبار الاتصال
        this.testConnection();
    }

    async testConnection() {
        try {
            const connection = await this.pool.getConnection();
            console.log('✅ Database connection established successfully');
            connection.release();
        } catch (error) {
            console.error('❌ Database connection failed:', error.message);
            // إعادة المحاولة بعد 5 ثواني
            setTimeout(() => this.testConnection(), 5000);
        }
    }

    async query(sql, params = []) {
        try {
            const [rows] = await this.pool.query(sql, params);
            return rows;
        } catch (error) {
            console.error('Database query error:', error);
            throw new Error(`Database error: ${error.message}`);
        }
    }

    async execute(sql, params = []) {
        try {
            const [result] = await this.pool.execute(sql, params);
            return result;
        } catch (error) {
            console.error('Database execute error:', error);
            throw new Error(`Database error: ${error.message}`);
        }
    }

    async transaction(operations) {
        const connection = await this.pool.getConnection();
        await connection.beginTransaction();

        try {
            const result = await operations(connection);
            await connection.commit();
            return result;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    async getConnection() {
        return await this.pool.getConnection();
    }

    async close() {
        if (this.pool) {
            await this.pool.end();
            console.log('Database connection pool closed');
        }
    }

    // دوال مساعدة
    async findOne(table, conditions) {
        const whereClause = Object.keys(conditions)
            .map(key => `${key} = ?`)
            .join(' AND ');
        
        const sql = `SELECT * FROM ${table} WHERE ${whereClause} LIMIT 1`;
        const params = Object.values(conditions);
        
        const rows = await this.query(sql, params);
        return rows[0] || null;
    }

    async insert(table, data) {
        const columns = Object.keys(data).join(', ');
        const placeholders = Object.keys(data).map(() => '?').join(', ');
        const values = Object.values(data);
        
        const sql = `INSERT INTO ${table} (${columns}) VALUES (${placeholders})`;
        const result = await this.execute(sql, values);
        
        return {
            id: result.insertId,
            affectedRows: result.affectedRows
        };
    }

    async update(table, data, conditions) {
        const setClause = Object.keys(data)
            .map(key => `${key} = ?`)
            .join(', ');
        
        const whereClause = Object.keys(conditions)
            .map(key => `${key} = ?`)
            .join(' AND ');
        
        const values = [...Object.values(data), ...Object.values(conditions)];
        
        const sql = `UPDATE ${table} SET ${setClause} WHERE ${whereClause}`;
        const result = await this.execute(sql, values);
        
        return {
            affectedRows: result.affectedRows,
            changedRows: result.changedRows
        };
    }

    async delete(table, conditions) {
        const whereClause = Object.keys(conditions)
            .map(key => `${key} = ?`)
            .join(' AND ');
        
        const sql = `DELETE FROM ${table} WHERE ${whereClause}`;
        const result = await this.execute(sql, Object.values(conditions));
        
        return {
            affectedRows: result.affectedRows
        };
    }
}

// إنشاء نسخة واحدة من قاعدة البيانات
const database = new Database();

// دوال مختصرة للاستخدام
module.exports = {
    query: (sql, params) => database.query(sql, params),
    execute: (sql, params) => database.execute(sql, params),
    transaction: (operations) => database.transaction(operations),
    getConnection: () => database.getConnection(),
    close: () => database.close(),
    findOne: (table, conditions) => database.findOne(table, conditions),
    insert: (table, data) => database.insert(table, data),
    update: (table, data, conditions) => database.update(table, data, conditions),
    delete: (table, conditions) => database.delete(table, conditions)
};
