import { Admin } from './Admin';
import { Customer } from './Customer';
import { Technician } from './Technician';
import { Category } from './Category';
import { Product } from './Product';
import { Order } from './Order';
import { OrderDetails } from './OrderDetails';
import { RepairOrder } from './RepairOrder';
import { RepairItem } from './RepairItem';
import { sequelize } from '../utils/database';
export { Admin, Customer, Technician, Category, Product, Order, OrderDetails, RepairOrder, RepairItem, sequelize };
declare const _default: {
    Admin: typeof Admin;
    Customer: typeof Customer;
    Technician: typeof Technician;
    Category: typeof Category;
    Product: typeof Product;
    Order: typeof Order;
    OrderDetails: typeof OrderDetails;
    RepairOrder: typeof RepairOrder;
    RepairItem: typeof RepairItem;
    sequelize: import("sequelize").Sequelize;
};
export default _default;
//# sourceMappingURL=index.d.ts.map