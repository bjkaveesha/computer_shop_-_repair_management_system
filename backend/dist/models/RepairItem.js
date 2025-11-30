"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RepairItem = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class RepairItem extends sequelize_1.Model {
}
exports.RepairItem = RepairItem;
RepairItem.init({
    Repair_Item_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Repair_Order_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'repair_order',
            key: 'Repair_Order_ID',
        },
    },
    Product_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'product',
            key: 'Product_Id',
        },
    },
    Quantity_Used: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: false,
    },
    Cost: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    Total_Cost: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    Created_At: {
        type: sequelize_1.DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize_1.DataTypes.NOW,
    },
}, {
    sequelize: database_1.sequelize,
    tableName: 'repair_item',
    timestamps: false,
});
//# sourceMappingURL=RepairItem.js.map