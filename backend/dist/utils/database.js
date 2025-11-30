"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConnection = exports.closeDB = exports.connectDB = exports.sequelize = void 0;
const sequelize_1 = require("sequelize");
const promise_1 = __importDefault(require("mysql2/promise"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    database: process.env.DB_NAME || 'Computer_shop',
    username: process.env.DB_USER || 'phpmyadmin',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    define: {
        timestamps: true,
        underscored: false,
        freezeTableName: true
    }
};
// Create Sequelize instance
exports.sequelize = new sequelize_1.Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    pool: dbConfig.pool,
    define: dbConfig.define,
});
// Test database connection
const connectDB = async () => {
    try {
        await exports.sequelize.authenticate();
        console.log('✅ Database connection established successfully.');
        // Sync models with database
        if (process.env.NODE_ENV === 'development') {
            await exports.sequelize.sync({ alter: true });
            console.log('✅ Database models synchronized.');
        }
    }
    catch (error) {
        console.error('❌ Unable to connect to the database:', error);
        throw error;
    }
};
exports.connectDB = connectDB;
// Close database connection
const closeDB = async () => {
    try {
        await exports.sequelize.close();
        console.log('✅ Database connection closed.');
    }
    catch (error) {
        console.error('❌ Error closing database connection:', error);
        throw error;
    }
};
exports.closeDB = closeDB;
// Create MySQL connection pool for direct queries
const connectionPool = promise_1.default.createPool({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.username,
    password: dbConfig.password,
    database: dbConfig.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});
// Export getConnection function for direct MySQL queries
const getConnection = () => connectionPool;
exports.getConnection = getConnection;
exports.default = exports.sequelize;
//# sourceMappingURL=database.js.map