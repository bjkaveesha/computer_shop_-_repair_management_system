"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Category = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../utils/database");
class Category extends sequelize_1.Model {
}
exports.Category = Category;
Category.init({
    Category_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    Category_Name: {
        type: sequelize_1.DataTypes.STRING(255),
        allowNull: false,
    },
    Description: {
        type: sequelize_1.DataTypes.TEXT,
        allowNull: true,
    },
    Parent_Category_ID: {
        type: sequelize_1.DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'category',
            key: 'Category_ID',
        },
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
}, {
    sequelize: database_1.sequelize,
    tableName: 'category',
    timestamps: false,
});
//# sourceMappingURL=Category.js.map