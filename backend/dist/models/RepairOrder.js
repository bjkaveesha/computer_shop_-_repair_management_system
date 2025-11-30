"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RepairOrder = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class RepairOrder extends sequelize_1.Model {
}
exports.RepairOrder = RepairOrder;
RepairOrder.init({
    Repair_Order_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Customer_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'customer',
            key: 'customer_Id',
        },
    },
    Technician_id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'technician',
            key: 'Technician_Id',
        },
    },
    Device_Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: true,
    },
    Device_Serial_No: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: true,
    },
    Repair_Status: {
        type: sequelize_1.DataTypes.ENUM('pending', 'in_progress', 'completed', 'cancelled'),
        allowNull: true,
        defaultValue: 'pending',
    },
    Warranty_Period: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
    },
    Repair_Description: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Status_Update: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Estimated_Cost: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    Actual_Cost: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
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
    tableName: 'repair_order',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
});
//# sourceMappingURL=RepairOrder.js.map