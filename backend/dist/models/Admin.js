"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Admin = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class Admin extends sequelize_1.Model {
}
exports.Admin = Admin;
Admin.init({
    Admin_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Admin_Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: false,
    },
    Username: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: false,
        unique: true,
    },
    Password: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: false,
    },
    Email: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: true,
        unique: true,
    },
    Phone: {
        type: sequelize_1.DataTypes.STRING(20),
        allowNull: true,
    },
    Address: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Created_At: {
        type: sequelize_1.DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
    Updated_At: {
        type: sequelize_1.DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
}, {
    sequelize: database_1.sequelize,
    tableName: 'admin',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
});
//# sourceMappingURL=Admin.js.map