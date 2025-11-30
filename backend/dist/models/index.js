"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sequelize = exports.RepairItem = exports.RepairOrder = exports.OrderDetails = exports.Order = exports.Product = exports.Category = exports.Technician = exports.Customer = exports.Admin = void 0;
// Import all models
const Admin_1 = require("./Admin");
Object.defineProperty(exports, "Admin", { enumerable: true, get: function () { return Admin_1.Admin; } });
const Customer_1 = require("./Customer");
Object.defineProperty(exports, "Customer", { enumerable: true, get: function () { return Customer_1.Customer; } });
const Technician_1 = require("./Technician");
Object.defineProperty(exports, "Technician", { enumerable: true, get: function () { return Technician_1.Technician; } });
const Category_1 = require("./Category");
Object.defineProperty(exports, "Category", { enumerable: true, get: function () { return Category_1.Category; } });
const Product_1 = require("./Product");
Object.defineProperty(exports, "Product", { enumerable: true, get: function () { return Product_1.Product; } });
const Order_1 = require("./Order");
Object.defineProperty(exports, "Order", { enumerable: true, get: function () { return Order_1.Order; } });
const OrderDetails_1 = require("./OrderDetails");
Object.defineProperty(exports, "OrderDetails", { enumerable: true, get: function () { return OrderDetails_1.OrderDetails; } });
const RepairOrder_1 = require("./RepairOrder");
Object.defineProperty(exports, "RepairOrder", { enumerable: true, get: function () { return RepairOrder_1.RepairOrder; } });
const RepairItem_1 = require("./RepairItem");
Object.defineProperty(exports, "RepairItem", { enumerable: true, get: function () { return RepairItem_1.RepairItem; } });
// Import database connection
const database_1 = require("../utils/database");
Object.defineProperty(exports, "sequelize", { enumerable: true, get: function () { return database_1.sequelize; } });
// Define associations
const setupAssociations = () => {
    // Customer associations
    Customer_1.Customer.hasMany(Order_1.Order, { foreignKey: 'custome_id', as: 'orders' });
    Customer_1.Customer.hasMany(RepairOrder_1.RepairOrder, { foreignKey: 'Customer_ID', as: 'repairOrders' });
    // Order associations
    Order_1.Order.belongsTo(Customer_1.Customer, { foreignKey: 'custome_id', as: 'customer' });
    Order_1.Order.belongsTo(Product_1.Product, { foreignKey: 'Product_Id', as: 'product' });
    Order_1.Order.hasMany(OrderDetails_1.OrderDetails, { foreignKey: 'Order_Id', as: 'orderDetails' });
    // Product associations
    Product_1.Product.belongsTo(Category_1.Category, { foreignKey: 'Category_Id', as: 'category' });
    Product_1.Product.hasMany(Order_1.Order, { foreignKey: 'Product_Id', as: 'orders' });
    // Category associations
    Category_1.Category.hasMany(Product_1.Product, { foreignKey: 'Category_Id', as: 'products' });
    Category_1.Category.belongsTo(Category_1.Category, { foreignKey: 'Parent_Category_ID', as: 'parentCategory' });
    Category_1.Category.hasMany(Category_1.Category, { foreignKey: 'Parent_Category_ID', as: 'subCategories' });
    // RepairOrder associations
    RepairOrder_1.RepairOrder.belongsTo(Customer_1.Customer, { foreignKey: 'Customer_ID', as: 'customer' });
    RepairOrder_1.RepairOrder.belongsTo(Technician_1.Technician, { foreignKey: 'Technician_id', as: 'technician' });
    RepairOrder_1.RepairOrder.hasMany(RepairItem_1.RepairItem, { foreignKey: 'Repair_Order_ID', as: 'repairItems' });
    // OrderDetails associations
    OrderDetails_1.OrderDetails.belongsTo(Product_1.Product, { foreignKey: 'Product_Id', as: 'product' });
    OrderDetails_1.OrderDetails.belongsTo(Order_1.Order, { foreignKey: 'Order_Id', as: 'order' });
    // RepairItem associations
    RepairItem_1.RepairItem.belongsTo(Product_1.Product, { foreignKey: 'Product_Id', as: 'product' });
    RepairItem_1.RepairItem.belongsTo(RepairOrder_1.RepairOrder, { foreignKey: 'Repair_Order_ID', as: 'repairOrder' });
    // Technician associations
    Technician_1.Technician.hasMany(RepairOrder_1.RepairOrder, { foreignKey: 'Technician_id', as: 'repairOrders' });
};
// Initialize associations
setupAssociations();
exports.default = {
    Admin: Admin_1.Admin,
    Customer: Customer_1.Customer,
    Technician: Technician_1.Technician,
    Category: Category_1.Category,
    Product: Product_1.Product,
    Order: Order_1.Order,
    OrderDetails: OrderDetails_1.OrderDetails,
    RepairOrder: RepairOrder_1.RepairOrder,
    RepairItem: RepairItem_1.RepairItem,
    sequelize: database_1.sequelize
};
//# sourceMappingURL=index.js.map