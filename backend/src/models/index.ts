// Import all models
import { Admin } from './Admin';
import { Customer } from './Customer';
import { Technician } from './Technician';
import { Category } from './Category';
import { Product } from './Product';
import { Order } from './Order';
import { OrderDetails } from './OrderDetails';
import { RepairOrder } from './RepairOrder';
import { RepairItem } from './RepairItem';

// Import database connection
import { sequelize } from '../utils/database';

// Define associations
const setupAssociations = () => {
  // Customer associations
  Customer.hasMany(Order, { foreignKey: 'custome_id', as: 'orders' });
  Customer.hasMany(RepairOrder, { foreignKey: 'Customer_ID', as: 'repairOrders' });

  // Order associations
  Order.belongsTo(Customer, { foreignKey: 'custome_id', as: 'customer' });
  Order.belongsTo(Product, { foreignKey: 'Product_Id', as: 'product' });
  Order.hasMany(OrderDetails, { foreignKey: 'Order_Id', as: 'orderDetails' });

  // Product associations
  Product.belongsTo(Category, { foreignKey: 'Category_Id', as: 'category' });
  Product.hasMany(Order, { foreignKey: 'Product_Id', as: 'orders' });

  // Category associations
  Category.hasMany(Product, { foreignKey: 'Category_Id', as: 'products' });
  Category.belongsTo(Category, { foreignKey: 'Parent_Category_ID', as: 'parentCategory' });
  Category.hasMany(Category, { foreignKey: 'Parent_Category_ID', as: 'subCategories' });

  // RepairOrder associations
  RepairOrder.belongsTo(Customer, { foreignKey: 'Customer_ID', as: 'customer' });
  RepairOrder.belongsTo(Technician, { foreignKey: 'Technician_id', as: 'technician' });
  RepairOrder.hasMany(RepairItem, { foreignKey: 'Repair_Order_ID', as: 'repairItems' });

  // OrderDetails associations
  OrderDetails.belongsTo(Product, { foreignKey: 'Product_Id', as: 'product' });
  OrderDetails.belongsTo(Order, { foreignKey: 'Order_Id', as: 'order' });

  // RepairItem associations
  RepairItem.belongsTo(Product, { foreignKey: 'Product_Id', as: 'product' });
  RepairItem.belongsTo(RepairOrder, { foreignKey: 'Repair_Order_ID', as: 'repairOrder' });

  // Technician associations
  Technician.hasMany(RepairOrder, { foreignKey: 'Technician_id', as: 'repairOrders' });
};

// Initialize associations
setupAssociations();

// Export all models and database connection
export {
  Admin,
  Customer,
  Technician,
  Category,
  Product,
  Order,
  OrderDetails,
  RepairOrder,
  RepairItem,
  sequelize
};

export default {
  Admin,
  Customer,
  Technician,
  Category,
  Product,
  Order,
  OrderDetails,
  RepairOrder,
  RepairItem,
  sequelize
};
