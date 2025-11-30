"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Order = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class Order extends sequelize_1.Model {
}
exports.Order = Order;
Order.init({
    order_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    custome_id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'customer',
            key: 'customer_Id',
        },
    },
    Product_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'product',
            key: 'Product_Id',
        },
    },
    order_date: {
        type: sequelize_1.DataTypes.DATE,
        allowNull: true,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
    order_status: {
        type: sequelize_1.DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
        allowNull: true,
        defaultValue: 'pending',
    },
    Total_amount: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    Product_Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: true,
    },
    Quantity: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 1,
    },
    Shipping_Address: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Billing_Address: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Payment_Method: {
        type: sequelize_1.DataTypes.STRING(50),
        allowNull: true,
    },
    Payment_Status: {
        type: sequelize_1.DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'),
        allowNull: true,
        defaultValue: 'pending',
    },
    Notes: {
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
    tableName: 'order',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
});
//# sourceMappingURL=Order.js.map