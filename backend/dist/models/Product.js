"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Product = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class Product extends sequelize_1.Model {
}
exports.Product = Product;
Product.init({
    Product_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Product_Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: false,
    },
    Quantity: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
    },
    Brand: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: true,
    },
    Price: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: false,
    },
    Description: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Amount: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    Category_Id: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'category',
            key: 'Category_ID',
        },
    },
    SKU: {
        type: sequelize_1.DataTypes.STRING(100),
        allowNull: true,
        unique: true,
    },
    Cost_Price: {
        type: sequelize_1.DataTypes.DECIMAL(10, 2),
        allowNull: true,
    },
    Min_Stock_Level: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 5,
    },
    Image_URL: {
        type: sequelize_1.DataTypes.STRING(500),
        allowNull: true,
    },
    Warranty_Year: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
    },
    Warranty_Month: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
    },
    Warranty_Details: {
        type: sequelize_1.DataTypes.TEXT,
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
    tableName: 'product',
    timestamps: true,
    createdAt: 'Created_At',
    updatedAt: 'Updated_At',
});
//# sourceMappingURL=Product.js.map