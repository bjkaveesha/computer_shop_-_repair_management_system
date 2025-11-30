"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Technician = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class Technician extends sequelize_1.Model {
}
exports.Technician = Technician;
Technician.init({
    Technician_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Technician_Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: false,
    },
    Contact_Number: {
        type: sequelize_1.DataTypes.STRING(20),
        allowNull: true,
    },
    NIC: {
        type: sequelize_1.DataTypes.STRING(20),
        allowNull: true,
        unique: true,
    },
    Address: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Email_Address: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: true,
        unique: true,
    },
    Job_Role: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: true,
    },
    Username: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: true,
        unique: true,
    },
    Password: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: true,
    },
    Hire_Date: {
        type: sequelize_1.DataTypes.DATEONLY,
        allowNull: true,
    },
    Salary: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    Is_Active: {
        type: sequelize_1.DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: true,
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
    tableName: 'technician',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
});
//# sourceMappingURL=Technician.js.map