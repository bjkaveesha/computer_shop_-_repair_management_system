"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderDetails = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class OrderDetails extends sequelize_1.Model {
}
exports.OrderDetails = OrderDetails;
OrderDetails.init({
    orderDetail_id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Product_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'product',
            key: 'Product_Id',
        },
    },
    Order_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'order',
            key: 'order_id',
        },
    },
    Unit_price: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    Quantity: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: false,
    },
    Total_Price: {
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
    tableName: 'orderdetails',
    timestamps: false,
});
//# sourceMappingURL=OrderDetails.js.map