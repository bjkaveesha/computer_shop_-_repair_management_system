"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Customer = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class Customer extends sequelize_1.Model {
}
exports.Customer = Customer;
Customer.init({
    customer_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: false,
    },
    Address: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Contact_number: {
        type: sequelize_1.DataTypes.STRING(20),
        allowNull: true,
    },
    email: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: true,
        unique: true,
    },
    NIC: {
        type: sequelize_1.DataTypes.STRING(20),
        allowNull: true,
        unique: true,
    },
    UserName: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: true,
        unique: true,
    },
    Password: {
        type: sequelize_1.DataTypes.STRING(255),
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
    tableName: 'customer',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
});
//# sourceMappingURL=Customer.js.map