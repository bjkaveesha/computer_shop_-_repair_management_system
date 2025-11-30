import { Model, Optional } from 'sequelize';
export interface OrderDetailsAttributes {
    orderDetail_id: number;
    Product_Id: number;
    Order_Id: number;
    Unit_price: number;
    Quantity: number;
    Total_Price: number;
    Created_At?: Date;
}
export interface OrderDetailsCreationAttributes extends Optional<OrderDetailsAttributes, 'orderDetail_id' | 'Created_At'> {
}
export declare class OrderDetails extends Model<OrderDetailsAttributes, OrderDetailsCreationAttributes> implements OrderDetailsAttributes {
    orderDetail_id: number;
    Product_Id: number;
    Order_Id: number;
    Unit_price: number;
    Quantity: number;
    Total_Price: number;
    readonly Created_At: Date;
}
//# sourceMappingURL=OrderDetails.d.ts.map